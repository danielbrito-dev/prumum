import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

// Marca parcelas vencidas em memória (status pending + due_date < hoje)
function markOverdue<T extends { status: string; due_date: string }>(
  installments: T[],
): (T & { is_overdue: boolean })[] {
  const today = new Date().toISOString().split('T')[0] as string;
  return installments.map((inst) => ({
    ...inst,
    is_overdue: inst.status === 'pending' && inst.due_date < today,
  }));
}

export const contractInstallmentsRouter = router({
  list: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at, updated_at')
        .eq('contract_id', input.contractId)
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return markOverdue(data ?? []);
    }),

  listByCompany: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      status: z.enum(['pending', 'paid', 'cancelled']).optional(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('contract_installments')
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at, updated_at')
        .eq('company_id', input.companyId)
        .order('due_date', { ascending: true })
        .order('sort_order', { ascending: true });

      if (input.status) {
        query = query.eq('status', input.status);
      }

      const { data, error } = await query;
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return markOverdue(data ?? []);
    }),

  summary: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .select('value, due_date, status, paid_at')
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const today = new Date().toISOString().split('T')[0] as string;
      const now = new Date();
      const thisYear = now.getFullYear();
      const thisMonth = now.getMonth() + 1; // 1-12

      let pendingTotal = 0;
      let overdueTotal = 0;
      let receivedThisMonth = 0;

      for (const inst of data ?? []) {
        if (inst.status === 'pending') {
          pendingTotal += inst.value;
          if (inst.due_date < today) {
            overdueTotal += inst.value;
          }
        }
        if (inst.status === 'paid' && inst.paid_at) {
          const [paidYear, paidMonth] = inst.paid_at.split('-').map(Number);
          if (paidYear === thisYear && paidMonth === thisMonth) {
            receivedThisMonth += inst.value;
          }
        }
      }

      return { pendingTotal, overdueTotal, receivedThisMonth };
    }),

  create: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
      description: z.string().trim().min(1),
      value: z.number(),
      dueDate: z.string(), // formato YYYY-MM-DD
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Próximo sort_order no contrato
      const { count } = await ctx.supabase
        .from('contract_installments')
        .select('id', { count: 'exact', head: true })
        .eq('contract_id', input.contractId);

      const sortOrder = (count ?? 0) + 1;

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .insert({
          contract_id: input.contractId,
          company_id: input.companyId,
          description: input.description,
          value: input.value,
          due_date: input.dueDate,
          sort_order: sortOrder,
        })
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar parcela.' });
      return data;
    }),

  createBatch: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
      totalValue: z.number().positive(),
      numberOfInstallments: z.number().int().min(1).max(120),
      startDate: z.string(), // YYYY-MM-DD da primeira parcela
      intervalDays: z.number().int().min(1).default(30),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const n = input.numberOfInstallments;
      const baseValue = Math.floor((input.totalValue / n) * 100) / 100; // centavos truncados
      const remainder = Math.round((input.totalValue - baseValue * n) * 100) / 100;

      // Próximo sort_order base
      const { count: existingCount } = await ctx.supabase
        .from('contract_installments')
        .select('id', { count: 'exact', head: true })
        .eq('contract_id', input.contractId);

      const baseSortOrder = (existingCount ?? 0) + 1;

      const installments = [];
      const startDateMs = new Date(input.startDate + 'T12:00:00Z').getTime();

      for (let i = 0; i < n; i++) {
        const dueDateMs = startDateMs + i * input.intervalDays * 24 * 60 * 60 * 1000;
        const dueDate = new Date(dueDateMs).toISOString().split('T')[0] as string;
        const isFirst = i === 0;
        const isLast = i === n - 1;

        // Primeira parcela = "Sinal"; última recebe o arredondamento
        const label = isFirst ? 'Sinal' : `Parcela ${i + 1}`;
        const value = isLast ? baseValue + remainder : baseValue;

        installments.push({
          contract_id: input.contractId,
          company_id: input.companyId,
          description: label,
          value,
          due_date: dueDate,
          sort_order: baseSortOrder + i,
        });
      }

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .insert(installments)
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at, updated_at');

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao gerar parcelas.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      description: z.string().trim().min(1).optional(),
      value: z.number().optional(),
      dueDate: z.string().optional(),
      status: z.enum(['pending', 'paid', 'cancelled']).optional(),
      paidAt: z.string().nullable().optional(),
      paymentMethod: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .update({
          ...(input.description !== undefined && { description: input.description }),
          ...(input.value !== undefined && { value: input.value }),
          ...(input.dueDate !== undefined && { due_date: input.dueDate }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.paidAt !== undefined && { paid_at: input.paidAt }),
          ...(input.paymentMethod !== undefined && { payment_method: input.paymentMethod }),
          ...(input.notes !== undefined && { notes: input.notes }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at, updated_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar parcela.' });
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Apenas parcelas pendentes podem ser excluídas
      const { error } = await ctx.supabase
        .from('contract_installments')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .eq('status', 'pending');

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
