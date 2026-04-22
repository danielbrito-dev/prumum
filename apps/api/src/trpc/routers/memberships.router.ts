import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const roleEnum = z.enum(['owner', 'admin', 'manager', 'member']);

const changeRoleInput = z.object({
  membershipId: z.string().uuid(),
  companyId: z.string().uuid(),
  role: roleEnum,
});

const revokeInput = z.object({
  membershipId: z.string().uuid(),
  companyId: z.string().uuid(),
});

export const membershipsRouter = router({
  /**
   * Lista membros de uma company. Qualquer membro pode ver os outros.
   */
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('memberships')
        .select('id, role, status, created_at, user:users(id, name, email, status)')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /**
   * Altera o papel de um membro. Apenas owner pode promover outro a owner;
   * admins podem criar/remover admins/members. (Owner não pode rebaixar a si
   * mesmo se for o único owner — bloqueio defensivo.)
   */
  changeRole: authedProcedure.input(changeRoleInput).mutation(async ({ ctx, input }) => {
    const myRole = await requireCompanyRole(ctx.supabase, input.companyId, ['owner', 'admin']);

    if (input.role === 'owner' && myRole !== 'owner') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Apenas owners podem promover outro usuário a owner.',
      });
    }

    // Buscar o membership alvo pra checar se é owner sendo rebaixado.
    const { data: target } = await ctx.supabase
      .from('memberships')
      .select('id, user_id, role')
      .eq('id', input.membershipId)
      .single();

    if (!target) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership não encontrado.' });
    }

    // Defesa: não deixar remover o último owner ativo da company.
    if (target.role === 'owner' && input.role !== 'owner') {
      const { count } = await ctx.supabase
        .from('memberships')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', input.companyId)
        .eq('role', 'owner')
        .eq('status', 'active');

      if ((count ?? 0) <= 1) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'A empresa precisa ter pelo menos um owner ativo.',
        });
      }
    }

    const { data, error } = await ctx.supabase
      .from('memberships')
      .update({ role: input.role })
      .eq('id', input.membershipId)
      .select('id, role, status')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  /**
   * Revoga um membership (status='revoked'). Não deleta — preserva auditoria.
   */
  revoke: authedProcedure.input(revokeInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId, ['owner', 'admin']);

    const { data: target } = await ctx.supabase
      .from('memberships')
      .select('id, role')
      .eq('id', input.membershipId)
      .single();

    if (!target) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership não encontrado.' });
    }

    if (target.role === 'owner') {
      const { count } = await ctx.supabase
        .from('memberships')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', input.companyId)
        .eq('role', 'owner')
        .eq('status', 'active');

      if ((count ?? 0) <= 1) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Não é possível revogar o último owner ativo.',
        });
      }
    }

    const { error } = await ctx.supabase
      .from('memberships')
      .update({ status: 'revoked' })
      .eq('id', input.membershipId);

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return { ok: true };
  }),
});
