import { TRPCError } from '@trpc/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, MembershipRole } from '@prumum/db';

/**
 * Garante que o usuário autenticado tem membership ativo na company.
 * Se `roles` for passado, exige um dos papéis listados.
 * Retorna o papel atual.
 */
export async function requireCompanyRole(
  supabase: SupabaseClient<Database>,
  companyId: string,
  roles?: MembershipRole[],
): Promise<MembershipRole> {
  const { data, error } = await supabase
    .rpc('current_user_role_in', { company: companyId })
    .single<MembershipRole | null>();

  if (error || !data) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Você não tem acesso a esta empresa.',
    });
  }

  if (roles && !roles.includes(data)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `Esta ação exige um dos papéis: ${roles.join(', ')}.`,
    });
  }

  return data;
}

/**
 * Slug seguro a partir de string livre (lowercase, sem acentos, hífen).
 */
export function toSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}
