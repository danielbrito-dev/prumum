import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { createServiceSupabase } from '../../supabase';
import { getResend } from '../../services/email.service';
import * as templates from '../../services/email-templates';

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

export const adminEmailsRouter = router({
  /** Lista owners de empresas (para seleção de destinatários) */
  listOwners: authedProcedure
    .input(
      z
        .object({
          status: z
            .enum(['trial', 'active', 'inactive', 'suspended', 'cancelled'])
            .optional(),
          birthdayMonth: z.number().min(1).max(12).optional(),
          search: z.string().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      let companiesQuery = service
        .from('companies')
        .select('id, name, status, created_at')
        .order('created_at', { ascending: false });

      if (input?.status) companiesQuery = companiesQuery.eq('status', input.status);
      if (input?.search) companiesQuery = companiesQuery.ilike('name', `%${input.search}%`);

      const { data: companies } = await companiesQuery;
      if (!companies) return [];

      // Buscar owners de todas as empresas
      const results: {
        companyId: string;
        companyName: string;
        companyStatus: string;
        companyCreatedAt: string;
        userId: string;
        userName: string | null;
        userEmail: string;
        userBirthday: string | null;
      }[] = [];

      for (const company of companies) {
        const { data: membership } = await service
          .from('memberships')
          .select('user_id')
          .eq('company_id', company.id)
          .eq('role', 'owner')
          .eq('status', 'active')
          .limit(1)
          .maybeSingle();

        if (!membership) continue;

        const { data: user } = await service
          .from('users')
          .select('id, name, email, birthday')
          .eq('id', membership.user_id)
          .single();

        if (!user?.email) continue;

        // Filtrar por mês de aniversário se especificado
        if (input?.birthdayMonth && user.birthday) {
          const month = new Date(user.birthday).getMonth() + 1;
          if (month !== input.birthdayMonth) continue;
        } else if (input?.birthdayMonth && !user.birthday) {
          continue;
        }

        results.push({
          companyId: company.id,
          companyName: company.name,
          companyStatus: company.status,
          companyCreatedAt: company.created_at,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          userBirthday: user.birthday,
        });
      }

      return results;
    }),

  /** Envia email em massa */
  send: authedProcedure
    .input(
      z.object({
        recipientIds: z.array(z.string().uuid()),
        templateId: z.enum([
          'birthday',
          'welcome',
          'tips_portal',
          'tips_deliveries',
          'tips_journal',
          'newsletter',
          'custom',
          'ambassador_invite',
          'ambassador_tips',
        ]),
        customSubject: z.string().optional(),
        customContent: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireSuperadmin(ctx.user.id);
      const service = createServiceSupabase();

      // Resolver destinatários
      const isAmbassadorTemplate = input.templateId === 'ambassador_invite' || input.templateId === 'ambassador_tips';
      const recipients: { email: string; companyName: string; couponCode: string | null }[] = [];

      for (const companyId of input.recipientIds) {
        const { data: company } = await service
          .from('companies')
          .select('name, ambassador_coupon_id')
          .eq('id', companyId)
          .single();

        const { data: membership } = await service
          .from('memberships')
          .select('user_id')
          .eq('company_id', companyId)
          .eq('role', 'owner')
          .eq('status', 'active')
          .limit(1)
          .maybeSingle();

        if (!membership || !company) continue;

        const { data: user } = await service
          .from('users')
          .select('email')
          .eq('id', membership.user_id)
          .single();

        if (!user?.email) continue;

        // Buscar cupom se for template de embaixador
        let couponCode: string | null = null;
        if (isAmbassadorTemplate && company.ambassador_coupon_id) {
          const { data: coupon } = await service
            .from('coupons')
            .select('code')
            .eq('id', company.ambassador_coupon_id)
            .single();
          couponCode = coupon?.code ?? null;
        }

        recipients.push({ email: user.email, companyName: company.name, couponCode });
      }

      if (recipients.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Nenhum destinatário válido.',
        });
      }

      let sent = 0;
      let failed = 0;
      const resend = getResend();

      for (const r of recipients) {
        let email: { subject: string; html: string };

        switch (input.templateId) {
          case 'birthday':
            email = templates.birthdayTemplate(r.companyName);
            break;
          case 'welcome':
            email = templates.welcomeTemplate(r.companyName);
            break;
          case 'tips_portal':
            email = templates.tipsPortalTemplate(r.companyName);
            break;
          case 'tips_deliveries':
            email = templates.tipsDeliveriesTemplate(r.companyName);
            break;
          case 'tips_journal':
            email = templates.tipsJournalTemplate(r.companyName);
            break;
          case 'newsletter':
            email = templates.newsletterTemplate(
              r.companyName,
              input.customContent ?? '',
            );
            break;
          case 'custom':
            email = templates.customTemplate(
              input.customSubject ?? 'Prumum',
              input.customContent ?? '',
              r.companyName,
            );
            break;
          case 'ambassador_invite':
            if (!r.couponCode) { failed++; continue; }
            email = templates.ambassadorInviteTemplate(r.companyName, r.couponCode);
            break;
          case 'ambassador_tips':
            if (!r.couponCode) { failed++; continue; }
            email = templates.ambassadorTipsTemplate(r.companyName, r.couponCode);
            break;
        }

        try {
          await resend.emails.send({
            from: 'Prumum <noreply@prumum.com>',
            to: r.email,
            subject: email.subject,
            html: email.html,
          });
          sent++;
        } catch {
          failed++;
        }
      }

      return { sent, failed, total: recipients.length };
    }),
});
