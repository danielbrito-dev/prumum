import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const projectRoomsRouter = router({
  list: authedProcedure
    .input(z.object({ projectId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('project_rooms')
        .select('id, project_id, company_id, name, description, sort_order, created_at')
        .eq('project_id', input.projectId)
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: true });
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  create: authedProcedure
    .input(z.object({
      projectId: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      // Get max sort_order
      const { data: existing } = await ctx.supabase
        .from('project_rooms')
        .select('sort_order')
        .eq('project_id', input.projectId)
        .order('sort_order', { ascending: false })
        .limit(1);
      const nextOrder = ((existing?.[0] as { sort_order: number } | undefined)?.sort_order ?? -1) + 1;

      const { data, error } = await ctx.supabase
        .from('project_rooms')
        .insert({
          project_id: input.projectId,
          company_id: input.companyId,
          name: input.name,
          description: input.description ?? null,
          sort_order: nextOrder,
        })
        .select('id, name, description, sort_order, created_at')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar cômodo.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      description: z.string().nullable().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('project_rooms')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, name, description, sort_order')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { error } = await ctx.supabase.from('project_rooms').delete().eq('id', input.id).eq('company_id', input.companyId);
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
