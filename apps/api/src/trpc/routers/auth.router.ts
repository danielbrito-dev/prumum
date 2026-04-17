import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { createServiceSupabase } from '../../supabase';
import { toSlug } from '../authz';

const createCompanyInput = z.object({
  name: z.string().trim().min(2, 'Informe o nome da empresa.'),
  cnpj: z.string().trim().optional(),
  phone: z.string().trim().optional(),
});

/**
 * Auth flows complementares aos do Supabase Auth.
 * Signup propriamente dito é feito pelo cliente via supabase.auth.signUp().
 * Aqui ficam:
 *   - me: dados do usuário autenticado + companies + client_access
 *   - createCompany: cria company + membership owner (precisa service_role)
 */
export const authRouter = router({
  /**
   * Retorna o usuário logado + lista de companies (memberships) e
   * client_access. Usado pra decidir destino pós-login (painel vs portal).
   */
  me: authedProcedure.query(async ({ ctx }) => {
    const userId = ctx.user.id;

    const [profileRes, membershipsRes, clientAccessRes] = await Promise.all([
      ctx.supabase.from('users').select('id, name, email, avatar_url, status').eq('id', userId).single(),
      ctx.supabase
        .from('memberships')
        .select('id, role, status, company:companies(id, name, slug, status, plan)')
        .eq('user_id', userId)
        .eq('status', 'active'),
      ctx.supabase
        .from('client_access')
        .select('id, status, client:clients(id, name, company_id), company:companies(id, name, slug)')
        .eq('user_id', userId)
        .eq('status', 'active'),
    ]);

    if (profileRes.error) {
      // Pode ser que o trigger ainda não tenha rodado — fallback no auth user.
      return {
        user: {
          id: userId,
          name: ctx.user.email?.split('@')[0] ?? 'Usuário',
          email: ctx.user.email ?? '',
          status: 'active' as const,
        },
        memberships: [],
        clientAccess: [],
      };
    }

    return {
      user: profileRes.data,
      memberships: membershipsRes.data ?? [],
      clientAccess: clientAccessRes.data ?? [],
    };
  }),

  /**
   * Cria uma nova company e torna o usuário autenticado owner ativo.
   * Usa service_role pra contornar RLS no INSERT inicial (não há membership ainda).
   */
  createCompany: authedProcedure.input(createCompanyInput).mutation(async ({ ctx, input }) => {
    const service = createServiceSupabase();

    // Garante que o perfil em public.users existe (trigger normalmente cuida disso).
    await service.from('users').upsert(
      {
        id: ctx.user.id,
        name: ctx.user.user_metadata?.name ?? ctx.user.email?.split('@')[0] ?? 'Usuário',
        email: ctx.user.email ?? '',
      },
      { onConflict: 'id', ignoreDuplicates: false },
    );

    // Se CNPJ foi fornecido, checa se já existe antes do insert.
    // Isso permite dar uma mensagem clara pro front em vez de erro genérico.
    const cleanCnpj = input.cnpj?.replace(/\D/g, '') || null;
    const formattedCnpj = cleanCnpj && cleanCnpj.length === 14
      ? `${cleanCnpj.slice(0, 2)}.${cleanCnpj.slice(2, 5)}.${cleanCnpj.slice(5, 8)}/${cleanCnpj.slice(8, 12)}-${cleanCnpj.slice(12)}`
      : cleanCnpj;

    if (formattedCnpj) {
      const { data: existing } = await service
        .from('companies')
        .select('id')
        .eq('cnpj', formattedCnpj)
        .maybeSingle();

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'CNPJ_ALREADY_EXISTS',
        });
      }
    }

    // Slug com retry (até 5 tentativas) em caso de conflito.
    const baseSlug = toSlug(input.name) || 'escritorio';
    let slug = baseSlug;
    let companyId: string | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
      const { data, error } = await service
        .from('companies')
        .insert({
          name: input.name,
          slug: candidate,
          cnpj: formattedCnpj,
          phone: input.phone || null,
        })
        .select('id, slug')
        .single();
      if (!error && data) {
        companyId = data.id;
        slug = data.slug;
        break;
      }
      // Se o duplicate é no CNPJ (race condition), trata igual
      if (error && error.message.toLowerCase().includes('cnpj')) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'CNPJ_ALREADY_EXISTS',
        });
      }
      if (error && !error.message.toLowerCase().includes('duplicate')) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      }
    }

    if (!companyId) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Não foi possível gerar um identificador único para a empresa.',
      });
    }

    const { error: memberError } = await service.from('memberships').insert({
      user_id: ctx.user.id,
      company_id: companyId,
      role: 'owner',
      status: 'active',
    });

    if (memberError) {
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: memberError.message });
    }

    return { id: companyId, slug };
  }),
});
