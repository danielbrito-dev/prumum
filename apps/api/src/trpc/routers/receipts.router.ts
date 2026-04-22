import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const receiptsRouter = router({
  list: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      contractId: z.string().uuid().optional(),
      installmentId: z.string().uuid().optional(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('receipts')
        .select(
          'id, company_id, installment_id, contract_id, number, payer_name, payer_document, amount, reference, payment_method, notes, emitted_at, created_by_user_id, created_at, updated_at',
        )
        .eq('company_id', input.companyId)
        .order('number', { ascending: false });

      if (input.contractId) query = query.eq('contract_id', input.contractId);
      if (input.installmentId) query = query.eq('installment_id', input.installmentId);

      const { data, error } = await query;
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  get: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('receipts')
        .select(
          'id, company_id, installment_id, contract_id, number, payer_name, payer_document, amount, reference, payment_method, notes, emitted_at, created_by_user_id, created_at, updated_at',
        )
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Recibo não encontrado.' });
      return data;
    }),

  // Garante que existe recibo pra uma parcela paga (cria se não existir)
  ensureForInstallment: authedProcedure
    .input(z.object({
      installmentId: z.string().uuid(),
      companyId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Se já existe, retorna
      const { data: existing } = await ctx.supabase
        .from('receipts')
        .select('id')
        .eq('installment_id', input.installmentId)
        .eq('company_id', input.companyId)
        .maybeSingle();

      if (existing) return { id: existing.id };

      // Buscar dados da parcela
      const { data: inst } = await ctx.supabase
        .from('contract_installments')
        .select('id, contract_id, description, value, paid_at, payment_method')
        .eq('id', input.installmentId)
        .eq('company_id', input.companyId)
        .single();

      if (!inst) throw new TRPCError({ code: 'NOT_FOUND', message: 'Parcela não encontrada.' });

      // Buscar contrato + cliente
      const { data: contract } = await ctx.supabase
        .from('contracts')
        .select('id, title, client_id')
        .eq('id', inst.contract_id)
        .single();

      if (!contract) throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado.' });

      const { data: client } = await ctx.supabase
        .from('clients')
        .select('name, document')
        .eq('id', contract.client_id)
        .single();

      if (!client) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente não encontrado.' });

      // Próximo número
      const { data: lastReceipt } = await ctx.supabase
        .from('receipts')
        .select('number')
        .eq('company_id', input.companyId)
        .order('number', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextNumber = ((lastReceipt?.number as number | undefined) ?? 0) + 1;

      const { data: created, error } = await ctx.supabase
        .from('receipts')
        .insert({
          company_id: input.companyId,
          installment_id: inst.id,
          contract_id: contract.id,
          number: nextNumber,
          payer_name: client.name,
          payer_document: client.document ?? null,
          amount: Number(inst.value),
          reference: `${contract.title} — ${inst.description}`,
          payment_method: inst.payment_method ?? null,
          emitted_at: inst.paid_at ?? new Date().toISOString().split('T')[0],
          created_by_user_id: ctx.user.id,
        })
        .select('id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao gerar recibo.' });
      return { id: created.id };
    }),
});
