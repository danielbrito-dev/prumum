import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@prumum/db';

/**
 * Cliente Supabase autenticado como o próprio usuário (RLS aplica).
 * Passar o access_token vindo do header Authorization do request.
 */
export function createRequestSupabase(accessToken: string | null): SupabaseClient<Database> {
  const url = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
  const anonKey = requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

  return createClient<Database>(url, anonKey, {
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cliente com service role — bypassa RLS. Usar apenas em fluxos administrativos
 * (ex: gerar token de acesso do cliente), nunca em rotas expostas ao browser sem guardas.
 */
export function createServiceSupabase(): SupabaseClient<Database> {
  const url = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
  const serviceKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`[prumum/api] missing env var: ${name}`);
  return value;
}
