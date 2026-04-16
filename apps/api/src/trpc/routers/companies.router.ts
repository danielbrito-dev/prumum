import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const updateCompanyInput = z.object({
  companyId: z.string().uuid(),
  name: z.string().trim().min(2).optional(),
  cnpj: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
});

export const companiesRouter = router({
  /**
   * Lista todas as companies onde o usuário tem membership ativo.
   * RLS já filtra automaticamente.
   */
  listMine: authedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from('companies')
      .select('id, name, slug, status, plan, created_at')
      .order('created_at', { ascending: false });

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  /**
   * Detalhes de uma company específica.
   */
  get: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from('companies')
        .select('id, name, slug, cnpj, phone, status, plan, created_at, updated_at')
        .eq('id', input.companyId)
        .single();

      if (error || !data) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });
      }
      return data;
    }),

  /**
   * Atualiza dados básicos da company. Apenas owner.
   */
  update: authedProcedure.input(updateCompanyInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId, ['owner']);

    const patch: {
      name?: string;
      cnpj?: string | null;
      phone?: string | null;
    } = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.cnpj !== undefined) patch.cnpj = input.cnpj;
    if (input.phone !== undefined) patch.phone = input.phone;

    const { data, error } = await ctx.supabase
      .from('companies')
      .update(patch)
      .eq('id', input.companyId)
      .select('id, name, slug, cnpj, phone, status, plan')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
