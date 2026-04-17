/**
 * Layout protegido do portal do cliente.
 * Verifica que o user tem client_access ativo.
 * Sem client_access → redireciona pra home do site.
 *
 * NÃO renderiza header — o header fica nos layouts filhos
 * (page.tsx da home e [projectId]/layout.tsx do projeto).
 */
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function ClientePortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/cliente/entrar');

  let hasClientAccess = false;
  try {
    const { data } = await supabase
      .from('client_access')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .returns<Array<{ id: string }>>();

    hasClientAccess = (data && data.length > 0) ?? false;
  } catch {
    // tabela pode não existir
  }

  if (!hasClientAccess) {
    redirect('/');
  }

  return <>{children}</>;
}
