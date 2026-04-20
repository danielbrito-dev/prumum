import { createServiceSupabase } from '../supabase';
import { TRPCError } from '@trpc/server';

const PLAN_LIMITS: Record<string, { maxClients: number | null; maxProjects: number | null; projectCountMode: 'total' | 'active' }> = {
  free: { maxClients: 3, maxProjects: 1, projectCountMode: 'total' },
  trial: { maxClients: 3, maxProjects: 1, projectCountMode: 'total' }, // trial = free
  starter: { maxClients: null, maxProjects: 3, projectCountMode: 'active' },
  pro: { maxClients: null, maxProjects: 6, projectCountMode: 'active' },
  enterprise: { maxClients: null, maxProjects: null, projectCountMode: 'active' },
  pilot: { maxClients: null, maxProjects: null, projectCountMode: 'active' }, // legacy
};

const PLAN_PRICES: Record<string, number> = {
  free: 0,
  starter: 99,
  pro: 249,
  enterprise: 500,
};

export function getPlanLimits(plan: string) {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.free!;
}

export function getPlanPrice(plan: string): number {
  return PLAN_PRICES[plan] ?? 0;
}

export async function checkClientLimit(supabase: any, companyId: string) {
  const service = createServiceSupabase();
  const { data: company } = await service.from('companies').select('plan').eq('id', companyId).single();
  const limits = getPlanLimits(company?.plan ?? 'free');

  if (limits.maxClients === null) return; // unlimited

  const { count } = await supabase
    .from('clients')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .eq('status', 'active');

  if ((count ?? 0) >= limits.maxClients) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `Seu plano permite até ${limits.maxClients} clientes ativos. Faça upgrade para adicionar mais.`,
    });
  }
}

export async function checkProjectLimit(supabase: any, companyId: string) {
  const service = createServiceSupabase();
  const { data: company } = await service.from('companies').select('plan').eq('id', companyId).single();
  const limits = getPlanLimits(company?.plan ?? 'free');

  if (limits.maxProjects === null) return; // unlimited

  let countQuery = supabase
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId);

  // Free plan counts ALL projects, paid plans count only active ones
  if (limits.projectCountMode === 'active') {
    countQuery = countQuery.in('status', ['active', 'paused']);
  }

  const { count } = await countQuery;

  if ((count ?? 0) >= limits.maxProjects) {
    const label = limits.projectCountMode === 'total' ? 'projeto' : 'projeto ativo';
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `Seu plano permite até ${limits.maxProjects} ${label}${limits.maxProjects > 1 ? 's' : ''}. Faça upgrade para criar mais.`,
    });
  }
}

export { PLAN_LIMITS, PLAN_PRICES };
