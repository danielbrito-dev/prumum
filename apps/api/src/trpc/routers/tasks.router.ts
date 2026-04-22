import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import type { Database } from '@prumum/db';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

type TaskUpdate = Database['public']['Tables']['tasks']['Update'];

const priorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);
const statusEnum = z.enum(['todo', 'doing', 'done', 'blocked']);

const TASK_SELECT =
  'id, company_id, project_id, stage_id, title, description, assignee_user_id, priority, status, blocked_reason, due_at, sort_order, completed_at, created_by_user_id, created_at, updated_at';

const PRIORITY_ORDER: Record<string, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const tasksRouter = router({
  /* ── Listar tarefas (com filtros) ──────────────────── */

  list: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        assigneeUserId: z.string().uuid().optional(),
        status: statusEnum.optional(),
        stageId: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('tasks')
        .select(TASK_SELECT)
        .eq('company_id', input.companyId);

      if (input.projectId) query = query.eq('project_id', input.projectId);
      if (input.assigneeUserId) query = query.eq('assignee_user_id', input.assigneeUserId);
      if (input.status) query = query.eq('status', input.status);
      if (input.stageId) query = query.eq('stage_id', input.stageId);

      const { data, error } = await query
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  /* ── Minhas tarefas ────────────────────────────────── */

  listMine: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('tasks')
        .select(TASK_SELECT)
        .eq('company_id', input.companyId)
        .eq('assignee_user_id', ctx.user.id);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const rows = data ?? [];

      // Ordena por prioridade (urgent → low) e depois por due_at asc (null por último).
      const sorted = [...rows].sort((a, b) => {
        const pa = PRIORITY_ORDER[a.priority] ?? 99;
        const pb = PRIORITY_ORDER[b.priority] ?? 99;
        if (pa !== pb) return pa - pb;
        if (!a.due_at && !b.due_at) return 0;
        if (!a.due_at) return 1;
        if (!b.due_at) return -1;
        return a.due_at.localeCompare(b.due_at);
      });

      return sorted;
    }),

  /* ── Criar tarefa ──────────────────────────────────── */

  create: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid(),
        title: z.string().trim().min(1),
        description: z.string().optional(),
        stageId: z.string().uuid().nullable().optional(),
        assigneeUserId: z.string().uuid().nullable().optional(),
        priority: priorityEnum.optional(),
        status: statusEnum.optional(),
        dueAt: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const status = input.status ?? 'todo';

      // Próximo sort_order = max + 1 dentro do mesmo project + status.
      const { data: lastRow } = await ctx.supabase
        .from('tasks')
        .select('sort_order')
        .eq('company_id', input.companyId)
        .eq('project_id', input.projectId)
        .eq('status', status)
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextSortOrder = (lastRow?.sort_order ?? 0) + 1;

      const { data, error } = await ctx.supabase
        .from('tasks')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          stage_id: input.stageId ?? null,
          title: input.title,
          description: input.description ?? null,
          assignee_user_id: input.assigneeUserId ?? null,
          priority: input.priority ?? 'medium',
          status,
          due_at: input.dueAt ?? null,
          sort_order: nextSortOrder,
          created_by_user_id: ctx.user.id,
        })
        .select(TASK_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar tarefa.' });
      return data;
    }),

  /* ── Atualizar tarefa (parcial) ────────────────────── */

  update: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        title: z.string().trim().min(1).optional(),
        description: z.string().nullable().optional(),
        stageId: z.string().uuid().nullable().optional(),
        assigneeUserId: z.string().uuid().nullable().optional(),
        priority: priorityEnum.optional(),
        status: statusEnum.optional(),
        blockedReason: z.string().nullable().optional(),
        dueAt: z.string().nullable().optional(),
        sortOrder: z.number().int().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Precisamos saber o status atual pra decidir sobre completed_at.
      const { data: current, error: fetchErr } = await ctx.supabase
        .from('tasks')
        .select('id, status')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !current) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Tarefa não encontrada.' });
      }

      const update: TaskUpdate = {};
      if (input.title !== undefined) update.title = input.title;
      if (input.description !== undefined) update.description = input.description;
      if (input.stageId !== undefined) update.stage_id = input.stageId;
      if (input.assigneeUserId !== undefined) update.assignee_user_id = input.assigneeUserId;
      if (input.priority !== undefined) update.priority = input.priority;
      if (input.blockedReason !== undefined) update.blocked_reason = input.blockedReason;
      if (input.dueAt !== undefined) update.due_at = input.dueAt;
      if (input.sortOrder !== undefined) update.sort_order = input.sortOrder;

      if (input.status !== undefined) {
        update.status = input.status;

        // Transições do completed_at.
        if (input.status === 'done' && current.status !== 'done') {
          update.completed_at = new Date().toISOString();
        } else if (input.status !== 'done' && current.status === 'done') {
          update.completed_at = null;
        }

        // Se saiu de blocked, limpa blocked_reason (se não foi passado explicitamente).
        if (input.status !== 'blocked' && input.blockedReason === undefined) {
          update.blocked_reason = null;
        }
      }

      const { data, error } = await ctx.supabase
        .from('tasks')
        .update(update)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(TASK_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar tarefa.' });
      return data;
    }),

  /* ── Atualizar somente status (transição rápida) ───── */

  updateStatus: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        status: statusEnum,
        blockedReason: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      if (input.status === 'blocked' && !input.blockedReason?.trim()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Informe o motivo do bloqueio.',
        });
      }

      const { data: current, error: fetchErr } = await ctx.supabase
        .from('tasks')
        .select('id, status')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !current) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Tarefa não encontrada.' });
      }

      const update: TaskUpdate = { status: input.status };

      if (input.status === 'done' && current.status !== 'done') {
        update.completed_at = new Date().toISOString();
      } else if (input.status !== 'done' && current.status === 'done') {
        update.completed_at = null;
      }

      if (input.status === 'blocked') {
        update.blocked_reason = input.blockedReason ?? null;
      } else {
        update.blocked_reason = null;
      }

      const { data, error } = await ctx.supabase
        .from('tasks')
        .update(update)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(TASK_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar status.' });
      return data;
    }),

  /* ── Reordenar tarefa ──────────────────────────────── */

  reorder: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        sortOrder: z.number().int(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('tasks')
        .update({ sort_order: input.sortOrder })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(TASK_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao reordenar tarefa.' });
      return data;
    }),

  /* ── Excluir tarefa ────────────────────────────────── */

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('tasks')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
