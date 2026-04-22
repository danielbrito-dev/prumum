import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import { notifyClientOnStageApproval } from '../../services/client-notification.service';

export const projectStagesRouter = router({
  /* ── Fases do projeto ──────────────────────────────── */

  list: authedProcedure
    .input(z.object({ projectId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .eq('project_id', input.projectId)
        .order('order_index', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  /**
   * Lista fases aguardando aprovação do cliente ou revisão, em toda a company.
   * Usado pelo dashboard gerencial.
   */
  listPendingApprovalForCompany: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: projects, error: projErr } = await ctx.supabase
        .from('projects')
        .select('id, name, client_id')
        .eq('company_id', input.companyId);

      if (projErr) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: projErr.message });
      const projectList = projects ?? [];
      if (projectList.length === 0) return [];

      const projectIds = projectList.map((p) => p.id);
      const { data: stages, error: stErr } = await ctx.supabase
        .from('project_stages')
        .select('id, project_id, name, status, due_at, approval_status, approval_deadline')
        .in('project_id', projectIds)
        .in('approval_status', ['pending', 'revision_requested'])
        .order('approval_deadline', { ascending: true, nullsFirst: false });

      if (stErr) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: stErr.message });

      const projectMap = new Map(projectList.map((p) => [p.id, p.name] as const));
      return (stages ?? []).map((s) => ({
        ...s,
        project_name: projectMap.get(s.project_id) ?? 'Projeto',
      }));
    }),

  create: authedProcedure
    .input(z.object({
      projectId: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      dueAt: z.string().nullable().optional(),
      approvalDeadline: z.string().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Próximo order_index
      const { count } = await ctx.supabase
        .from('project_stages')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', input.projectId);

      const orderIndex = (count ?? 0) + 1;

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .insert({
          project_id: input.projectId,
          name: input.name,
          order_index: orderIndex,
          due_at: input.dueAt ?? null,
          approval_deadline: input.approvalDeadline ?? null,
        })
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar fase.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      status: z.enum(['pending', 'in_progress', 'done']).optional(),
      dueAt: z.string().nullable().optional(),
      approvalDeadline: z.string().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.dueAt !== undefined && { due_at: input.dueAt }),
          ...(input.approvalDeadline !== undefined && { approval_deadline: input.approvalDeadline }),
          ...(input.status === 'done' && { completed_at: new Date().toISOString() }),
        })
        .eq('id', input.id)
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar fase.' });

      // Quando a fase é concluída e ainda está aguardando aprovação, avisa o cliente.
      if (input.status === 'done' && data?.approval_status === 'pending') {
        notifyClientOnStageApproval({
          projectId: data.project_id,
          stageName: data.name,
        }).catch((err) => console.error('[stages.update] notify client failed:', err));
      }

      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('project_stages')
        .delete()
        .eq('id', input.id);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),

  /* ── Aprovação de fases ────────────────────────────── */

  approve: authedProcedure
    .input(z.object({ stageId: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .update({
          approval_status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by_user_id: ctx.user.id,
          status: 'done',
          completed_at: new Date().toISOString(),
        })
        .eq('id', input.stageId)
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao aprovar fase.' });
      return data;
    }),

  requestRevision: authedProcedure
    .input(z.object({
      stageId: z.string().uuid(),
      companyId: z.string().uuid(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .update({
          approval_status: 'revision_requested',
        })
        .eq('id', input.stageId)
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao solicitar revisão.' });
      return data;
    }),

  /* ── Serviços vinculados a fases ───────────────────── */

  linkService: authedProcedure
    .input(z.object({
      stageId: z.string().uuid(),
      serviceId: z.string().uuid(),
      companyId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stage_services')
        .insert({
          stage_id: input.stageId,
          service_id: input.serviceId,
          company_id: input.companyId,
        })
        .select('id, stage_id, service_id, company_id, created_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao vincular serviço.' });
      return data;
    }),

  unlinkService: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('project_stage_services')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),

  listServicesByStage: authedProcedure
    .input(z.object({ stageId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_stage_services')
        .select('id, stage_id, service_id, company_id, created_at')
        .eq('stage_id', input.stageId)
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),
});
