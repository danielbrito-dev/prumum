import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

function isUniqueViolation(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '23505') return true;
  const msg = (err.message ?? '').toLowerCase();
  return msg.includes('unique') || msg.includes('duplicate');
}

const projectStatusSchema = z.enum(['draft', 'active', 'paused', 'completed', 'archived']);

const STAGE_SELECT_FIELDS =
  'id, company_id, name, description, sort_order, project_status_on_enter, is_visible_to_client, client_fallback_stage_id, created_at, updated_at';

export const companyStagesRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('company_stages')
        .select(STAGE_SELECT_FIELDS)
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  create: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      description: z.string().optional(),
      projectStatusOnEnter: projectStatusSchema.optional(),
      isVisibleToClient: z.boolean().optional(),
      clientFallbackStageId: z.string().uuid().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Próximo sort_order (max + 1)
      const { data: existing } = await ctx.supabase
        .from('company_stages')
        .select('sort_order')
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: false })
        .limit(1);
      const nextOrder = ((existing?.[0] as { sort_order: number } | undefined)?.sort_order ?? -1) + 1;

      const { data, error } = await ctx.supabase
        .from('company_stages')
        .insert({
          company_id: input.companyId,
          name: input.name,
          description: input.description ?? null,
          sort_order: nextOrder,
          ...(input.projectStatusOnEnter !== undefined && {
            project_status_on_enter: input.projectStatusOnEnter,
          }),
          ...(input.isVisibleToClient !== undefined && { is_visible_to_client: input.isVisibleToClient }),
          ...(input.clientFallbackStageId !== undefined && { client_fallback_stage_id: input.clientFallbackStageId }),
        })
        .select(STAGE_SELECT_FIELDS)
        .single();

      if (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe uma fase com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar fase.' });
      }
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      description: z.string().nullable().optional(),
      sortOrder: z.number().optional(),
      projectStatusOnEnter: projectStatusSchema.optional(),
      isVisibleToClient: z.boolean().optional(),
      clientFallbackStageId: z.string().uuid().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('company_stages')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
          ...(input.projectStatusOnEnter !== undefined && {
            project_status_on_enter: input.projectStatusOnEnter,
          }),
          ...(input.isVisibleToClient !== undefined && { is_visible_to_client: input.isVisibleToClient }),
          ...(input.clientFallbackStageId !== undefined && { client_fallback_stage_id: input.clientFallbackStageId }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(STAGE_SELECT_FIELDS)
        .single();

      if (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe uma fase com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar fase.' });
      }
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('company_stages')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
