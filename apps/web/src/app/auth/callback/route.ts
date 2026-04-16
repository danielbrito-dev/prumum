import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Auth callback canonical do Supabase SSR.
 *
 * Recebe `?code=...` do magic link (confirm signup, invite, magic link, change
 * email) e troca por session via PKCE (`exchangeCodeForSession`). Cookies de
 * sessão são gravados pela mesma instância de createServerSupabase via
 * createServerClient com cookie handlers.
 *
 * Aceita `?next=` pra redirecionar pra página específica pós-autenticação
 * (default `/painel`). Sanitiza pra evitar open redirect (apenas paths
 * relativos do próprio site).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next') ?? '/painel';

  // Open-redirect guard: só permite paths relativos ao próprio site.
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/painel';

  if (!code) {
    return NextResponse.redirect(
      `${origin}/entrar?error=${encodeURIComponent('callback-sem-code')}`,
    );
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // eslint-disable-next-line no-console
    console.error('[prumum/web] auth callback error:', error.message);
    return NextResponse.redirect(
      `${origin}/entrar?error=${encodeURIComponent('callback-falhou')}`,
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
