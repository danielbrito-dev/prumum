import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import type { Database } from '@prumum/db';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

type MeetingUpdate = Database['public']['Tables']['meetings']['Update'];

const kindEnum = z.enum(['meeting', 'visit']);
const statusEnum = z.enum(['scheduled', 'done', 'cancelled']);

const MEETING_SELECT =
  'id, company_id, project_id, kind, title, scheduled_at, duration_minutes, location, status, summary, next_steps, created_by_user_id, created_at, updated_at';

const PARTICIPANT_SELECT = 'id, meeting_id, user_id, client_id, name, created_at';

export const meetingsRouter = router({
  /* ── Listar reuniões (com filtros + participantes) ─────── */

  list: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        kind: kindEnum.optional(),
        status: statusEnum.optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('meetings')
        .select(MEETING_SELECT)
        .eq('company_id', input.companyId);

      if (input.projectId) query = query.eq('project_id', input.projectId);
      if (input.kind) query = query.eq('kind', input.kind);
      if (input.status) query = query.eq('status', input.status);

      const { data, error } = await query.order('scheduled_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const meetings = data ?? [];
      if (meetings.length === 0) return [];

      // Segunda query: participantes (evita JOIN complexo — mesmo pattern do contracts).
      const meetingIds = meetings.map((m) => m.id);
      const { data: participants, error: partsErr } = await ctx.supabase
        .from('meeting_participants')
        .select(PARTICIPANT_SELECT)
        .in('meeting_id', meetingIds);

      if (partsErr) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: partsErr.message });

      const partsMap = new Map<string, typeof participants>();
      for (const p of participants ?? []) {
        if (!partsMap.has(p.meeting_id)) partsMap.set(p.meeting_id, []);
        partsMap.get(p.meeting_id)!.push(p);
      }

      return meetings.map((m) => ({ ...m, participants: partsMap.get(m.id) ?? [] }));
    }),

  /* ── Próximas reuniões do user (7 dias) ─────────────────── */

  upcomingForUser: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const now = new Date();
      const in7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      // Reuniões onde user é criador OU participante, nos próximos 7 dias.
      // Faz duas queries e une — simples e correto.
      const [createdRes, participantRes] = await Promise.all([
        ctx.supabase
          .from('meetings')
          .select(MEETING_SELECT)
          .eq('company_id', input.companyId)
          .eq('status', 'scheduled')
          .eq('created_by_user_id', ctx.user.id)
          .gte('scheduled_at', now.toISOString())
          .lte('scheduled_at', in7d.toISOString()),
        ctx.supabase
          .from('meeting_participants')
          .select('meeting_id')
          .eq('user_id', ctx.user.id),
      ]);

      if (createdRes.error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: createdRes.error.message });
      }
      if (participantRes.error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: participantRes.error.message });
      }

      const participantMeetingIds = Array.from(
        new Set((participantRes.data ?? []).map((p) => p.meeting_id)),
      );

      let participantMeetings: NonNullable<typeof createdRes.data> = [];
      if (participantMeetingIds.length > 0) {
        const { data, error } = await ctx.supabase
          .from('meetings')
          .select(MEETING_SELECT)
          .eq('company_id', input.companyId)
          .eq('status', 'scheduled')
          .in('id', participantMeetingIds)
          .gte('scheduled_at', now.toISOString())
          .lte('scheduled_at', in7d.toISOString());

        if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
        participantMeetings = data ?? [];
      }

      // Deduplicar por id
      const byId = new Map<string, (typeof participantMeetings)[number]>();
      for (const m of createdRes.data ?? []) byId.set(m.id, m);
      for (const m of participantMeetings) byId.set(m.id, m);

      const merged = Array.from(byId.values()).sort((a, b) =>
        a.scheduled_at.localeCompare(b.scheduled_at),
      );

      return merged.slice(0, 10);
    }),

  /* ── Criar reunião ──────────────────────────────────────── */

  create: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid().nullable().optional(),
        kind: kindEnum,
        title: z.string().trim().min(1),
        scheduledAt: z.string(), // ISO timestamp
        durationMinutes: z.number().int().positive().nullable().optional(),
        location: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('meetings')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId ?? null,
          kind: input.kind,
          title: input.title,
          scheduled_at: input.scheduledAt,
          duration_minutes: input.durationMinutes ?? null,
          location: input.location ?? null,
          created_by_user_id: ctx.user.id,
        })
        .select(MEETING_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar reunião.' });
      return data;
    }),

  /* ── Atualizar reunião (parcial) ────────────────────────── */

  update: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        title: z.string().trim().min(1).optional(),
        scheduledAt: z.string().optional(),
        durationMinutes: z.number().int().positive().nullable().optional(),
        location: z.string().nullable().optional(),
        status: statusEnum.optional(),
        summary: z.string().nullable().optional(),
        nextSteps: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const update: MeetingUpdate = {};
      if (input.title !== undefined) update.title = input.title;
      if (input.scheduledAt !== undefined) update.scheduled_at = input.scheduledAt;
      if (input.durationMinutes !== undefined) update.duration_minutes = input.durationMinutes;
      if (input.location !== undefined) update.location = input.location;
      if (input.status !== undefined) update.status = input.status;
      if (input.summary !== undefined) update.summary = input.summary;
      if (input.nextSteps !== undefined) update.next_steps = input.nextSteps;

      const { data, error } = await ctx.supabase
        .from('meetings')
        .update(update)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(MEETING_SELECT)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar reunião.' });
      return data;
    }),

  /* ── Excluir reunião ───────────────────────────────────── */

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('meetings')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),

  /* ── Adicionar participante ─────────────────────────────── */

  addParticipant: authedProcedure
    .input(
      z.object({
        meetingId: z.string().uuid(),
        companyId: z.string().uuid(),
        userId: z.string().uuid().nullable().optional(),
        clientId: z.string().uuid().nullable().optional(),
        name: z.string().trim().min(1).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Valida que pelo menos um identificador foi passado (user / client / nome livre).
      if (!input.userId && !input.clientId && !input.name) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Informe um membro, um cliente ou um nome livre para o participante.',
        });
      }

      // Confirma que a reunião pertence à company (defesa dupla, RLS já cobre).
      const { data: meeting, error: fetchErr } = await ctx.supabase
        .from('meetings')
        .select('id, company_id')
        .eq('id', input.meetingId)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !meeting) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Reunião não encontrada.' });
      }

      const { data, error } = await ctx.supabase
        .from('meeting_participants')
        .insert({
          meeting_id: input.meetingId,
          user_id: input.userId ?? null,
          client_id: input.clientId ?? null,
          name: input.name ?? null,
        })
        .select(PARTICIPANT_SELECT)
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao adicionar participante.' });
      }
      return data;
    }),

  /* ── Remover participante ──────────────────────────────── */

  removeParticipant: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Confirma que o participante pertence a uma reunião da company
      // antes de deletar — evita que qualquer id seja removido via tRPC.
      const { data: participant } = await ctx.supabase
        .from('meeting_participants')
        .select('id, meeting_id')
        .eq('id', input.id)
        .single();

      if (!participant) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Participante não encontrado.' });
      }

      const { data: meeting } = await ctx.supabase
        .from('meetings')
        .select('id, company_id')
        .eq('id', participant.meeting_id)
        .single();

      if (!meeting || meeting.company_id !== input.companyId) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Participante não encontrado.' });
      }

      const { error } = await ctx.supabase
        .from('meeting_participants')
        .delete()
        .eq('id', input.id);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
