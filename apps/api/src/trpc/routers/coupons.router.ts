import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const couponsRouter = router({
  /** Valida um código de cupom — retorna info do cupom se válido */
  validate: authedProcedure
    .input(z.object({ code: z.string().trim().min(1) }))
    .query(async ({ ctx, input }) => {
      const { data: coupon } = await ctx.supabase
        .from('coupons')
        .select('id, code, owner_name, discount_percent, commission_percent, duration_months, status')
        .eq('code', input.code.toUpperCase())
        .eq('status', 'active')
        .maybeSingle();

      if (!coupon) return null;
      return coupon;
    }),

  /** Aplica um cupom a uma empresa */
  applyCoupon: authedProcedure
    .input(z.object({ companyId: z.string().uuid(), code: z.string().trim().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId, ['owner']);

      // Verifica se a empresa já tem cupom aplicado
      const { data: existing } = await ctx.supabase
        .from('coupon_usages')
        .select('id')
        .eq('company_id', input.companyId)
        .maybeSingle();

      if (existing) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Esta empresa já possui um cupom aplicado.' });
      }

      // Valida o cupom
      const { data: coupon } = await ctx.supabase
        .from('coupons')
        .select('id, code, discount_percent, duration_months, status')
        .eq('code', input.code.toUpperCase())
        .eq('status', 'active')
        .maybeSingle();

      if (!coupon) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Cupom inválido ou expirado.' });
      }

      // Verifica se o dono do cupom não está aplicando na própria empresa
      const { data: couponFull } = await ctx.supabase
        .from('coupons')
        .select('owner_company_id')
        .eq('id', coupon.id)
        .single();

      if (couponFull?.owner_company_id === input.companyId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Você não pode usar seu próprio cupom.' });
      }

      // Calcula expiração
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + coupon.duration_months);

      // Aplica
      const { data, error } = await ctx.supabase
        .from('coupon_usages')
        .insert({
          coupon_id: coupon.id,
          company_id: input.companyId,
          expires_at: expiresAt.toISOString(),
        })
        .select('id, coupon_id, applied_at, expires_at, status')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao aplicar cupom.' });
      return data;
    }),

  /** Busca cupom ativo aplicado a uma empresa */
  getUsage: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data } = await ctx.supabase
        .from('coupon_usages')
        .select('id, coupon_id, applied_at, expires_at, status')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .maybeSingle();

      if (!data) return null;

      // Busca detalhes do cupom
      const { data: coupon } = await ctx.supabase
        .from('coupons')
        .select('code, owner_name, discount_percent, commission_percent, duration_months')
        .eq('id', data.coupon_id)
        .single();

      return { ...data, coupon };
    }),

  /** Info de embaixador para uma empresa (se ela for embaixadora) */
  getAmbassadorInfo: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Verifica se a empresa é embaixadora
      const { data: company } = await ctx.supabase
        .from('companies')
        .select('is_ambassador, ambassador_coupon_id')
        .eq('id', input.companyId)
        .single();

      if (!company?.is_ambassador || !company.ambassador_coupon_id) return null;

      // Busca detalhes do cupom
      const { data: coupon } = await ctx.supabase
        .from('coupons')
        .select('id, code, commission_percent, discount_percent')
        .eq('id', company.ambassador_coupon_id)
        .single();

      if (!coupon) return null;

      // Conta indicações ativas
      const { data: usages } = await ctx.supabase
        .from('coupon_usages')
        .select('id')
        .eq('coupon_id', coupon.id)
        .eq('status', 'active');

      const activeReferrals = usages?.length ?? 0;
      const monthlySubscription = 500;
      const discountedPrice = monthlySubscription * (1 - coupon.discount_percent / 100);
      const commissionPerReferral = discountedPrice * (coupon.commission_percent / 100);
      const totalMonthlyCommission = commissionPerReferral * activeReferrals;

      return {
        couponCode: coupon.code,
        discountPercent: coupon.discount_percent,
        commissionPercent: coupon.commission_percent,
        activeReferrals,
        commissionPerReferral,
        totalMonthlyCommission,
      };
    }),
});
