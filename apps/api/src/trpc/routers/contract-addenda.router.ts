import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const contractAddendaRouter = router({
  list: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_addenda')
        .select('id, contract_id, company_id, title, description, additional_value, change_type, status, created_at, updated_at')
        .eq('contract_id', input.contractId)
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  create: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
      title: z.string().trim().min(1),
      description: z.string().optional(),
      additionalValue: z.number().optional(),
      changeType: z.enum(['minor', 'major']),
      generateInstallment: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_addenda')
        .insert({
          contract_id: input.contractId,
          company_id: input.companyId,
          title: input.title,
          description: input.description ?? null,
          additional_value: input.additionalValue ?? null,
          change_type: input.changeType,
        })
        .select('id, contract_id, company_id, title, description, additional_value, change_type, status, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar aditivo.' });

      // Gerar parcela de cobrança se solicitado
      if (input.generateInstallment && input.additionalValue && input.additionalValue > 0) {
        const { count } = await ctx.supabase
          .from('contract_installments')
          .select('id', { count: 'exact', head: true })
          .eq('contract_id', input.contractId);

        const sortOrder = (count ?? 0) + 1;
        const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] as string;

        await ctx.supabase
          .from('contract_installments')
          .insert({
            contract_id: input.contractId,
            company_id: input.companyId,
            description: `Aditivo: ${input.title}`,
            value: input.additionalValue,
            due_date: dueDate,
            sort_order: sortOrder,
          });
      }

      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      title: z.string().trim().min(1).optional(),
      description: z.string().nullable().optional(),
      additionalValue: z.number().nullable().optional(),
      changeType: z.enum(['minor', 'major']).optional(),
      status: z.enum(['draft', 'approved', 'cancelled']).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_addenda')
        .update({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.additionalValue !== undefined && { additional_value: input.additionalValue }),
          ...(input.changeType !== undefined && { change_type: input.changeType }),
          ...(input.status !== undefined && { status: input.status }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, contract_id, company_id, title, description, additional_value, change_type, status, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar aditivo.' });
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Apenas aditivos em rascunho podem ser excluídos
      const { error } = await ctx.supabase
        .from('contract_addenda')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .eq('status', 'draft');

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
