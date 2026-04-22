import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import * as asaas from '../../services/asaas.service';
import { getPlanLimits, getPlanPrice } from '../../services/plan-limits.service';

export const billingRouter = router({
  /** Assinatura atual da company (a mais recente). */
  getSubscription: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data } = await ctx.supabase
        .from('subscriptions')
        .select('*')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return data;
    }),

  /** Histórico de pagamentos da company. */
  listPayments: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data } = await ctx.supabase
        .from('payments')
        .select('*')
        .eq('company_id', input.companyId)
        .order('due_date', { ascending: false })
        .limit(50);

      return data ?? [];
    }),

  /** Retorna informações do plano atual, limites e uso. */
  getPlanInfo: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: company } = await ctx.supabase
        .from('companies')
        .select('plan, is_ambassador')
        .eq('id', input.companyId)
        .single();

      const plan = company?.plan ?? 'free';
      const limits = getPlanLimits(plan);
      const price = getPlanPrice(plan);

      // Contagem de clientes ativos
      const { count: clientCount } = await ctx.supabase
        .from('clients')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', input.companyId)
        .eq('status', 'active');

      // Contagem de projetos conforme modo do plano
      let projectCount: number;
      if (limits.projectCountMode === 'total') {
        const { count } = await ctx.supabase
          .from('projects')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', input.companyId);
        projectCount = count ?? 0;
      } else {
        const { count } = await ctx.supabase
          .from('projects')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', input.companyId)
          .in('status', ['active', 'paused']);
        projectCount = count ?? 0;
      }

      return {
        plan,
        price,
        isAmbassador: company?.is_ambassador ?? false,
        limits: { maxClients: limits.maxClients, maxProjects: limits.maxProjects },
        usage: { clients: clientCount ?? 0, projects: projectCount },
      };
    }),

  /** Cria assinatura no Asaas e salva no DB. Apenas owner. */
  createSubscription: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        plan: z.enum(['starter', 'pro', 'enterprise']),
        billingType: z.enum(['BOLETO', 'CREDIT_CARD', 'PIX']),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId, ['owner']);

      // Busca dados da company
      const { data: company } = await ctx.supabase
        .from('companies')
        .select('id, name, cnpj, email, phone, is_ambassador')
        .eq('id', input.companyId)
        .single();

      if (!company)
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });

      // Embaixadores não precisam de assinatura
      if (company.is_ambassador) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Embaixadores não precisam de assinatura.',
        });
      }

      if (!company.cnpj)
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'CNPJ é obrigatório para criar assinatura.',
        });

      // Verifica se já tem customer no Asaas
      const { data: existing } = await ctx.supabase
        .from('subscriptions')
        .select('asaas_customer_id')
        .eq('company_id', input.companyId)
        .not('asaas_customer_id', 'is', null)
        .limit(1)
        .maybeSingle();

      let customerId = existing?.asaas_customer_id;

      if (!customerId) {
        const customer = await asaas.createCustomer({
          name: company.name,
          cpfCnpj: company.cnpj.replace(/\D/g, ''),
          email: company.email ?? undefined,
          phone: company.phone ?? undefined,
        });
        customerId = (customer as { id: string }).id;
      }

      // Preço base do plano selecionado
      const planPrice = getPlanPrice(input.plan);
      let subscriptionValue = planPrice;

      // Verifica se há cupom ativo para aplicar desconto
      const { data: couponUsage } = await ctx.supabase
        .from('coupon_usages')
        .select('id, coupon_id, status')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .maybeSingle();

      if (couponUsage) {
        const { data: coupon } = await ctx.supabase
          .from('coupons')
          .select('discount_percent')
          .eq('id', couponUsage.coupon_id)
          .single();

        if (coupon) {
          subscriptionValue = planPrice * (1 - coupon.discount_percent / 100);
        }
      }

      // Nome do plano para descrição
      const planLabels: Record<string, string> = { starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' };
      const planLabel = planLabels[input.plan] ?? input.plan;

      // Cria assinatura no Asaas
      const nextDueDate = new Date();
      nextDueDate.setDate(nextDueDate.getDate() + 30);
      const dueDateStr = nextDueDate.toISOString().split('T')[0]!;

      const subscription = await asaas.createSubscription({
        customer: customerId!,
        billingType: input.billingType,
        value: subscriptionValue,
        cycle: 'MONTHLY',
        description: `Prumum ${planLabel} — Assinatura mensal`,
        nextDueDate: dueDateStr,
      });

      // Persiste no banco
      const { data: sub, error } = await ctx.supabase
        .from('subscriptions')
        .insert({
          company_id: input.companyId,
          asaas_customer_id: customerId!,
          asaas_subscription_id: (subscription as { id: string }).id,
          plan: input.plan,
          status: (subscription as { status: string }).status,
          billing_type: input.billingType,
          value: subscriptionValue,
          next_due_date: dueDateStr,
        })
        .select('*')
        .single();

      if (error)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao salvar assinatura.',
        });

      // Atualiza o plano da company
      await ctx.supabase
        .from('companies')
        .update({ plan: input.plan })
        .eq('id', input.companyId);

      return sub;
    }),
});
