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

export const companyRoomsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('company_rooms')
        .select('id, company_id, name, description, sort_order, created_at, updated_at')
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
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Próximo sort_order (max + 1)
      const { data: existing } = await ctx.supabase
        .from('company_rooms')
        .select('sort_order')
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: false })
        .limit(1);
      const nextOrder = ((existing?.[0] as { sort_order: number } | undefined)?.sort_order ?? -1) + 1;

      const { data, error } = await ctx.supabase
        .from('company_rooms')
        .insert({
          company_id: input.companyId,
          name: input.name,
          description: input.description ?? null,
          sort_order: nextOrder,
        })
        .select('id, company_id, name, description, sort_order, created_at, updated_at')
        .single();

      if (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um cômodo com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar cômodo.' });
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
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('company_rooms')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, company_id, name, description, sort_order, created_at, updated_at')
        .single();

      if (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um cômodo com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar cômodo.' });
      }
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('company_rooms')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
