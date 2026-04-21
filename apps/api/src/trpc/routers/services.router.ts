import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const servicesRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Serviços do sistema (company_id IS NULL)
      const { data: systemServices, error: e1 } = await ctx.supabase
        .from('services')
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at, updated_at')
        .is('company_id', null)
        .eq('status', 'active')
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });

      // Serviços da empresa
      const { data: companyServices, error: e2 } = await ctx.supabase
        .from('services')
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at, updated_at')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });

      if (e1) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e1.message });
      if (e2) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e2.message });

      // Sistema primeiro, depois da empresa
      return [...(systemServices ?? []), ...(companyServices ?? [])];
    }),

  create: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      description: z.string().optional(),
      category: z.string().optional(),
      defaultPrice: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Calcular próximo sort_order dentro da categoria/empresa
      const { count } = await ctx.supabase
        .from('services')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', input.companyId);

      const sortOrder = (count ?? 0) + 1;

      const { data, error } = await ctx.supabase
        .from('services')
        .insert({
          company_id: input.companyId,
          name: input.name,
          description: input.description ?? null,
          category: input.category ? input.category.toUpperCase() : null,
          default_price: input.defaultPrice ?? null,
          sort_order: sortOrder,
        })
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar serviço.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      description: z.string().nullable().optional(),
      category: z.string().nullable().optional(),
      defaultPrice: z.number().nullable().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('services')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.category !== undefined && {
            category: input.category ? input.category.toUpperCase() : null,
          }),
          ...(input.defaultPrice !== undefined && { default_price: input.defaultPrice }),
          ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId) // garante que só atualiza serviços da empresa
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar serviço.' });
      return data;
    }),

  archive: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('services')
        .update({ status: 'archived' })
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
