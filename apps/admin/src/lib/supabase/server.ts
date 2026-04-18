import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@prumum/db';

type CookiesToSet = Array<{ name: string; value: string; options: CookieOptions }>;

/**
 * Cliente Supabase para uso em Server Components, Server Actions e Route Handlers.
 * Em Next 16, `cookies()` é async — por isso esta função também é async.
 */
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Chamado de um Server Component — cookies são read-only.
            // A sessão é refrescada no proxy.ts antes de chegar aqui.
          }
        },
      },
    },
  );
}
