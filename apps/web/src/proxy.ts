/**
 * Next.js 16 Proxy (antigo middleware).
 * Renovar a sessão Supabase em toda request e proteger rotas `/painel/*`.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { Database } from '@prumum/db';

type CookiesToSet = Array<{ name: string; value: string; options: CookieOptions }>;

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // /painel/* e /onboarding/* — exige sessão, redireciona pro login do escritório
  if ((pathname.startsWith('/painel') || pathname.startsWith('/onboarding')) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/entrar';
    return NextResponse.redirect(loginUrl);
  }

  // /cliente/* — exige sessão (exceto /cliente/entrar), redireciona pro login do cliente
  if (pathname.startsWith('/cliente') && !pathname.startsWith('/cliente/entrar') && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/cliente/entrar';
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
