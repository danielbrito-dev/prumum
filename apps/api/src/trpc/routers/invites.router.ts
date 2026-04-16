import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { randomBytes, createHash } from 'node:crypto';
import { router, authedProcedure, publicProcedure } from '../trpc';
import { createServiceSupabase } from '../../supabase';
import { requireCompanyRole } from '../authz';

const createTeamInviteInput = z.object({
  companyId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(['admin', 'member']),
});

const createClientInviteInput = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  email: z.string().email(),
});

const tokenInput = z.object({ token: z.string().min(8) });

function generateTokenPair() {
  const raw = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

export const invitesRouter = router({
  /**
   * Lista convites pendentes/históricos de uma company.
   */
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId, ['owner', 'admin']);

      const { data, error } = await ctx.supabase
        .from('invites')
        .select('id, email, kind, role, client_id, status, expires_at, accepted_at, created_at')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /**
   * Cria convite de equipe. Retorna a URL completa pra ser enviada via e-mail.
   * O envio do e-mail propriamente dito é responsabilidade de outro fluxo
   * (Resend ou Supabase auth.admin.inviteUserByEmail).
   */
  createTeam: authedProcedure
    .input(createTeamInviteInput)
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId, ['owner', 'admin']);

      const { raw, hash } = generateTokenPair();
      const service = createServiceSupabase();

      const { data, error } = await service
        .from('invites')
        .insert({
          company_id: input.companyId,
          email: input.email.toLowerCase(),
          kind: 'team',
          role: input.role,
          token: hash,
          invited_by_user_id: ctx.user.id,
        })
        .select('id, expires_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const webUrl = process.env.WEB_URL ?? 'http://localhost:3000';
      return {
        id: data.id,
        url: `${webUrl}/aceitar/${raw}`,
        expiresAt: data.expires_at,
      };
    }),

  /**
   * Cria convite de cliente (vínculo client_access).
   */
  createClient: authedProcedure
    .input(createClientInviteInput)
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { raw, hash } = generateTokenPair();
      const service = createServiceSupabase();

      const { data, error } = await service
        .from('invites')
        .insert({
          company_id: input.companyId,
          email: input.email.toLowerCase(),
          kind: 'client',
          client_id: input.clientId,
          token: hash,
          invited_by_user_id: ctx.user.id,
        })
        .select('id, expires_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const webUrl = process.env.WEB_URL ?? 'http://localhost:3000';
      return {
        id: data.id,
        url: `${webUrl}/aceitar/${raw}`,
        expiresAt: data.expires_at,
      };
    }),

  /**
   * Valida um token (sem aceitar) — usado pelo front pra exibir os detalhes
   * do convite (nome da empresa, papel etc) antes do usuário se cadastrar.
   */
  preview: publicProcedure.input(tokenInput).query(async ({ input }) => {
    const hash = createHash('sha256').update(input.token).digest('hex');
    const service = createServiceSupabase();

    const { data, error } = await service
      .from('invites')
      .select(
        'id, email, kind, role, status, expires_at, company:companies(name, slug), client:clients(name)',
      )
      .eq('token', hash)
      .single();

    if (error || !data) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Convite inválido.' });
    }

    if (data.status !== 'pending') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Este convite já foi usado ou cancelado.' });
    }

    if (new Date(data.expires_at).getTime() < Date.now()) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Este convite expirou.' });
    }

    return data;
  }),

  /**
   * Aceita um convite. O usuário precisa estar autenticado (já fez signup ou
   * login antes) e o e-mail da conta precisa bater com o e-mail do convite.
   * Cria membership (team) ou client_access (client) conforme o kind.
   */
  accept: authedProcedure.input(tokenInput).mutation(async ({ ctx, input }) => {
    const hash = createHash('sha256').update(input.token).digest('hex');
    const service = createServiceSupabase();

    const { data: invite, error: inviteErr } = await service
      .from('invites')
      .select('id, company_id, email, kind, role, client_id, status, expires_at')
      .eq('token', hash)
      .single();

    if (inviteErr || !invite) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Convite inválido.' });
    }
    if (invite.status !== 'pending') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Este convite já foi usado.' });
    }
    if (new Date(invite.expires_at).getTime() < Date.now()) {
      // Marca como expirado pra não tentarem de novo
      await service.from('invites').update({ status: 'expired' }).eq('id', invite.id);
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Este convite expirou.' });
    }
    if ((ctx.user.email ?? '').toLowerCase() !== invite.email.toLowerCase()) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'O e-mail da sua conta não corresponde ao convite.',
      });
    }

    // Garante perfil em public.users.
    await service.from('users').upsert(
      {
        id: ctx.user.id,
        name: ctx.user.user_metadata?.name ?? invite.email.split('@')[0],
        email: ctx.user.email ?? invite.email,
      },
      { onConflict: 'id' },
    );

    if (invite.kind === 'team') {
      const { error } = await service
        .from('memberships')
        .upsert(
          {
            user_id: ctx.user.id,
            company_id: invite.company_id,
            role: invite.role!,
            status: 'active',
          },
          { onConflict: 'user_id,company_id' },
        );
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    } else {
      const { error } = await service
        .from('client_access')
        .upsert(
          {
            user_id: ctx.user.id,
            company_id: invite.company_id,
            client_id: invite.client_id!,
            access_role: 'client_viewer',
            status: 'active',
          },
          { onConflict: 'client_id,user_id' },
        );
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }

    await service
      .from('invites')
      .update({ status: 'accepted', accepted_at: new Date().toISOString() })
      .eq('id', invite.id);

    return {
      kind: invite.kind,
      companyId: invite.company_id,
    };
  }),

  /**
   * Cancela um convite pendente.
   */
  cancel: authedProcedure
    .input(z.object({ inviteId: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId, ['owner', 'admin']);

      const { error } = await ctx.supabase
        .from('invites')
        .update({ status: 'cancelled' })
        .eq('id', input.inviteId)
        .eq('status', 'pending');

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
