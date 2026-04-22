import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import type { Database } from '@prumum/db';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

type TimeEntryUpdate = Database['public']['Tables']['time_entries']['Update'];

const TIME_ENTRY_SELECT =
  'id, company_id, project_id, task_id, user_id, started_at, ended_at, duration_minutes, description, created_at, updated_at';

function calcDurationMinutes(startedAt: string, endedAt: string): number {
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  return Math.round((end - start) / 60000);
}

export const timeEntriesRouter = router({
  /* ── Entry ativa do user (timer em andamento) ──────── */

  current: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('time_entries')
        .select(TIME_ENTRY_SELECT)
        .eq('company_id', input.companyId)
        .eq('user_id', ctx.user.id)
        .is('ended_at', null)
        .maybeSingle();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      if (!data) return null;

      // Segunda query pra enriquecer com nome do projeto e título da task
      // (pattern de meetings, evita JOIN complexo com inferência do PostgrestJs).
      const [projRes, taskRes] = await Promise.all([
        ctx.supabase
          .from('projects')
          .select('id, name')
          .eq('id', data.project_id)
          .maybeSingle(),
        data.task_id
          ? ctx.supabase
              .from('tasks')
              .select('id, title')
              .eq('id', data.task_id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      return {
        ...data,
        project_name: projRes.data?.name ?? null,
        task_title: taskRes.data?.title ?? null,
      };
    }),

  /* ── Start timer ─────────────────────────────────────── */

  start: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid(),
        taskId: z.string().uuid().nullable().optional(),
        description: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Pré-valida timer ativo (dá erro amigável antes de bater no unique index).
      const { data: existing } = await ctx.supabase
        .from('time_entries')
        .select('id')
        .eq('company_id', input.companyId)
        .eq('user_id', ctx.user.id)
        .is('ended_at', null)
        .maybeSingle();

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Você já tem um apontamento em andamento.',
        });
      }

      const { data, error } = await ctx.supabase
        .from('time_entries')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          task_id: input.taskId ?? null,
          user_id: ctx.user.id,
          started_at: new Date().toISOString(),
          ended_at: null,
          description: input.description ?? null,
        })
        .select(TIME_ENTRY_SELECT)
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      return data;
    }),

  /* ── Stop timer ──────────────────────────────────────── */

  stop: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: entry, error: fetchErr } = await ctx.supabase
        .from('time_entries')
        .select('id, user_id, started_at, ended_at')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !entry) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Apontamento não encontrado.' });
      }
      if (entry.user_id !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas o dono pode parar o apontamento.' });
      }
      if (entry.ended_at) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Este apontamento já foi encerrado.' });
      }

      const endedAt = new Date().toISOString();
      const durationMinutes = calcDurationMinutes(entry.started_at, endedAt);

      const { data, error } = await ctx.supabase
        .from('time_entries')
        .update({
          ended_at: endedAt,
          duration_minutes: durationMinutes,
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(TIME_ENTRY_SELECT)
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      return data;
    }),

  /* ── Lançamento manual ───────────────────────────────── */

  create: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid(),
        taskId: z.string().uuid().nullable().optional(),
        startedAt: z.string(), // ISO
        endedAt: z.string().nullable().optional(),
        durationMinutes: z.number().int().positive().nullable().optional(),
        description: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let endedAt = input.endedAt ?? null;
      let durationMinutes = input.durationMinutes ?? null;

      if (!endedAt && !durationMinutes) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Informe o horário de término ou a duração.',
        });
      }

      // Se só veio endedAt, calcula duração.
      if (endedAt && !durationMinutes) {
        durationMinutes = calcDurationMinutes(input.startedAt, endedAt);
        if (durationMinutes <= 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Término deve ser após o início.' });
        }
      }
      // Se só veio duração, calcula endedAt.
      if (!endedAt && durationMinutes) {
        const startMs = new Date(input.startedAt).getTime();
        endedAt = new Date(startMs + durationMinutes * 60000).toISOString();
      }

      const { data, error } = await ctx.supabase
        .from('time_entries')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          task_id: input.taskId ?? null,
          user_id: ctx.user.id,
          started_at: input.startedAt,
          ended_at: endedAt,
          duration_minutes: durationMinutes,
          description: input.description ?? null,
        })
        .select(TIME_ENTRY_SELECT)
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      return data;
    }),

  /* ── Listar apontamentos ─────────────────────────────── */

  list: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        userId: z.string().uuid().optional(),
        taskId: z.string().uuid().optional(),
        from: z.string().optional(), // ISO
        to: z.string().optional(), // ISO
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('time_entries')
        .select(TIME_ENTRY_SELECT)
        .eq('company_id', input.companyId);

      if (input.projectId) query = query.eq('project_id', input.projectId);
      if (input.userId) query = query.eq('user_id', input.userId);
      if (input.taskId) query = query.eq('task_id', input.taskId);
      if (input.from) query = query.gte('started_at', input.from);
      if (input.to) query = query.lte('started_at', input.to);

      const { data, error } = await query
        .order('started_at', { ascending: false })
        .limit(200);

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }

      const entries = data ?? [];
      if (entries.length === 0) return [];

      // Enriquecer com nome do projeto e título da task (2 queries).
      const projectIds = Array.from(new Set(entries.map((e) => e.project_id)));
      const taskIds = Array.from(
        new Set(entries.map((e) => e.task_id).filter((t): t is string => !!t)),
      );

      const [projRes, tasksRes] = await Promise.all([
        projectIds.length > 0
          ? ctx.supabase.from('projects').select('id, name').in('id', projectIds)
          : Promise.resolve({ data: [], error: null }),
        taskIds.length > 0
          ? ctx.supabase.from('tasks').select('id, title').in('id', taskIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

      const projectMap = new Map<string, string>();
      for (const p of projRes.data ?? []) projectMap.set(p.id, p.name);
      const taskMap = new Map<string, string>();
      for (const t of tasksRes.data ?? []) taskMap.set(t.id, t.title);

      return entries.map((e) => ({
        ...e,
        project_name: projectMap.get(e.project_id) ?? null,
        task_title: e.task_id ? taskMap.get(e.task_id) ?? null : null,
      }));
    }),

  /* ── Atualizar apontamento (manual edit) ─────────────── */

  update: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        taskId: z.string().uuid().nullable().optional(),
        startedAt: z.string().optional(),
        endedAt: z.string().nullable().optional(),
        durationMinutes: z.number().int().positive().nullable().optional(),
        description: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: current, error: fetchErr } = await ctx.supabase
        .from('time_entries')
        .select('id, user_id, started_at, ended_at, duration_minutes')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !current) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Apontamento não encontrado.' });
      }
      if (current.user_id !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas o dono pode editar o apontamento.' });
      }

      const update: TimeEntryUpdate = {};
      if (input.projectId !== undefined) update.project_id = input.projectId;
      if (input.taskId !== undefined) update.task_id = input.taskId;
      if (input.description !== undefined) update.description = input.description;
      if (input.startedAt !== undefined) update.started_at = input.startedAt;
      if (input.endedAt !== undefined) update.ended_at = input.endedAt;
      if (input.durationMinutes !== undefined) update.duration_minutes = input.durationMinutes;

      // Recalcula duration se qualquer data mudou e não foi passada duração explicita.
      const newStartedAt = input.startedAt ?? current.started_at;
      const newEndedAt =
        input.endedAt !== undefined ? input.endedAt : current.ended_at;

      if (
        input.durationMinutes === undefined &&
        (input.startedAt !== undefined || input.endedAt !== undefined) &&
        newEndedAt
      ) {
        update.duration_minutes = calcDurationMinutes(newStartedAt, newEndedAt);
      }

      const { data, error } = await ctx.supabase
        .from('time_entries')
        .update(update)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(TIME_ENTRY_SELECT)
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      return data;
    }),

  /* ── Excluir apontamento ─────────────────────────────── */

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: entry } = await ctx.supabase
        .from('time_entries')
        .select('id, user_id')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (!entry) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Apontamento não encontrado.' });
      }
      if (entry.user_id !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas o dono pode excluir o apontamento.' });
      }

      const { error } = await ctx.supabase
        .from('time_entries')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
      return { ok: true };
    }),

  /* ── Resumo por projeto ──────────────────────────────── */

  summaryByProject: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        from: z.string().optional(),
        to: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('time_entries')
        .select('project_id, duration_minutes')
        .eq('company_id', input.companyId)
        .not('duration_minutes', 'is', null);

      if (input.from) query = query.gte('started_at', input.from);
      if (input.to) query = query.lte('started_at', input.to);

      const { data, error } = await query;
      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }

      const entries = data ?? [];
      const totals = new Map<string, number>();
      for (const e of entries) {
        const mins = e.duration_minutes ?? 0;
        totals.set(e.project_id, (totals.get(e.project_id) ?? 0) + mins);
      }

      const projectIds = Array.from(totals.keys());
      if (projectIds.length === 0) return [];

      const { data: projs, error: projErr } = await ctx.supabase
        .from('projects')
        .select('id, name')
        .in('id', projectIds);

      if (projErr) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: projErr.message });
      }

      const nameMap = new Map<string, string>();
      for (const p of projs ?? []) nameMap.set(p.id, p.name);

      return Array.from(totals.entries())
        .map(([projectId, totalMinutes]) => ({
          projectId,
          projectName: nameMap.get(projectId) ?? 'Projeto',
          totalMinutes,
        }))
        .sort((a, b) => b.totalMinutes - a.totalMinutes);
    }),

  /* ── Resumo por usuário ──────────────────────────────── */

  summaryByUser: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        from: z.string().optional(),
        to: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('time_entries')
        .select('user_id, duration_minutes')
        .eq('company_id', input.companyId)
        .not('duration_minutes', 'is', null);

      if (input.from) query = query.gte('started_at', input.from);
      if (input.to) query = query.lte('started_at', input.to);

      const { data, error } = await query;
      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }

      const entries = data ?? [];
      const totals = new Map<string, number>();
      for (const e of entries) {
        const mins = e.duration_minutes ?? 0;
        totals.set(e.user_id, (totals.get(e.user_id) ?? 0) + mins);
      }

      const userIds = Array.from(totals.keys());
      if (userIds.length === 0) return [];

      const { data: users, error: userErr } = await ctx.supabase
        .from('users')
        .select('id, name')
        .in('id', userIds);

      if (userErr) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: userErr.message });
      }

      const nameMap = new Map<string, string>();
      for (const u of users ?? []) nameMap.set(u.id, u.name);

      return Array.from(totals.entries())
        .map(([userId, totalMinutes]) => ({
          userId,
          userName: nameMap.get(userId) ?? 'Usuário',
          totalMinutes,
        }))
        .sort((a, b) => b.totalMinutes - a.totalMinutes);
    }),
});
