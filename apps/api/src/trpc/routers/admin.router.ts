import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { createServiceSupabase } from '../../supabase';

/**
 * Middleware: verifica que o user é superadmin.
 */
async function requireSuperadmin(userId: string) {
  const service = createServiceSupabase();
  const { data } = await service
    .from('users')
    .select('is_superadmin')
    .eq('id', userId)
    .single();

  if (!data?.is_superadmin) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso restrito.' });
  }
}

export const adminRouter = router({
  /** Dashboard stats */
  stats: authedProcedure.query(async ({ ctx }) => {
    await requireSuperadmin(ctx.user.id);
    const service = createServiceSupabase();

    const [companiesRes, activeRes, ambassadorsRes, subscriptionsRes, cancelledRes] = await Promise.all([
      service.from('companies').select('id', { count: 'exact', head: true }),
      service.from('companies').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      service.from('companies').select('id', { count: 'exact', head: true }).eq('is_ambassador', true),
      service.from('subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      service.from('companies').select('id', { count: 'exact', head: true }).eq('status', 'cancelled'),
    ]);

    const total = companiesRes.count ?? 0;
    const active = activeRes.count ?? 0;
    const ambassadors = ambassadorsRes.count ?? 0;
    const activeSubscriptions = subscriptionsRes.count ?? 0;
    const cancelled = cancelledRes.count ?? 0;
    const churnRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;

    return { total, active, ambassadors, activeSubscriptions, cancelled, churnRate };
  }),

  /** List companies with stats */
  listCompanies: authedProcedure
    .input(z.object({
      status: z.enum(['trial', 'active', 'inactive', 'suspended', 'cancelled']).optional(),
      search: z.string().optional(),
      limit: z.number().min(1).max(100).optional(),
      offset: z.number().min(0).optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      let query = service
        .from('companies')
        .select('id, name, slug, cnpj, email, phone, status, plan, is_ambassador, ambassador_coupon_id, created_at, updated_at')
        .order('created_at', { ascending: false });

      if (input?.status) query = query.eq('status', input.status);
      if (input?.search) query = query.ilike('name', `%${input.search}%`);
      if (input?.limit) query = query.limit(input.limit);
      if (input?.offset) query = query.range(input.offset, input.offset + (input?.limit ?? 20) - 1);

      const { data, error } = await query;
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      // Count total for pagination
      let countQuery = service.from('companies').select('id', { count: 'exact', head: true });
      if (input?.status) countQuery = countQuery.eq('status', input.status);
      if (input?.search) countQuery = countQuery.ilike('name', `%${input.search}%`);
      const { count } = await countQuery;

      return { items: data ?? [], total: count ?? 0 };
    }),

  /** Get company detail */
  getCompany: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      const [companyRes, membersRes, subscriptionRes, couponRes] = await Promise.all([
        service.from('companies').select('*').eq('id', input.companyId).single(),
        service.from('memberships').select('id, role, status, created_at, user:users(id, name, email)').eq('company_id', input.companyId).eq('status', 'active').order('created_at', { ascending: true }),
        service.from('subscriptions').select('*').eq('company_id', input.companyId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        service.from('coupon_usages').select('id, applied_at, expires_at, status, coupon:coupons(code, owner_name)').eq('company_id', input.companyId).maybeSingle(),
      ]);

      if (companyRes.error || !companyRes.data) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });
      }

      return {
        company: companyRes.data,
        members: membersRes.data ?? [],
        subscription: subscriptionRes.data,
        couponUsage: couponRes.data,
      };
    }),

  /** Toggle ambassador status */
  toggleAmbassador: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      const { data: company } = await service
        .from('companies')
        .select('id, name, is_ambassador, ambassador_coupon_id')
        .eq('id', input.companyId)
        .single();

      if (!company) throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });

      if (company.is_ambassador) {
        // Desativar embaixador
        await service.from('companies').update({ is_ambassador: false, ambassador_coupon_id: null }).eq('id', input.companyId);
        // Desativar cupom se existir
        if (company.ambassador_coupon_id) {
          await service.from('coupons').update({ status: 'inactive' }).eq('id', company.ambassador_coupon_id);
        }
        return { isAmbassador: false, couponCode: null };
      } else {
        // Ativar como embaixador — criar cupom automaticamente
        const code = company.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) + Math.floor(Math.random() * 100);
        const { data: coupon, error } = await service
          .from('coupons')
          .insert({
            code,
            owner_name: company.name,
            owner_company_id: input.companyId,
            discount_percent: 50,
            commission_percent: 10,
            duration_months: 12,
            status: 'active',
          })
          .select('id, code')
          .single();

        if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar cupom.' });

        await service.from('companies').update({ is_ambassador: true, ambassador_coupon_id: coupon.id }).eq('id', input.companyId);

        return { isAmbassador: true, couponCode: coupon.code };
      }
    }),

  /** Update company status */
  updateCompanyStatus: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      status: z.enum(['trial', 'active', 'inactive', 'suspended', 'cancelled']),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      const { error } = await service
        .from('companies')
        .update({ status: input.status })
        .eq('id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),

  /** Recent companies (for dashboard) */
  recentCompanies: authedProcedure.query(async ({ ctx }) => {
    await requireSuperadmin(ctx.user.id);
    const service = createServiceSupabase();

    const { data } = await service
      .from('companies')
      .select('id, name, status, plan, is_ambassador, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    return data ?? [];
  }),
});
