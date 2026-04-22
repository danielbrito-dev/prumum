import { redirect } from 'next/navigation';
import { PrumumMark } from '@/components/site/prumum-mark';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { MobileDrawer } from '@/components/layout/mobile-drawer';
import { createServerSupabase } from '@/lib/supabase/server';
import { UserMenu } from '@/components/layout/user-menu';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { TimerWidget } from '@/components/layout/timer-widget';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/entrar?next=/painel');

  // Garante que o user tem ao menos um membership ativo. Sem isso, ele ainda
  // não pertence a nenhuma empresa e precisa passar pelo onboarding.
  // Tolerante a erro de tabela inexistente (migrations ainda não aplicadas).
  let hasMembership = false;
  let activeCompanyId: string | null = null;
  try {
    const { data } = await supabase
      .from('memberships')
      .select('id, company_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .returns<Array<{ id: string; company_id: string }>>();

    if (data && data.length > 0) {
      hasMembership = true;
      activeCompanyId = data[0]?.company_id ?? null;
    }
  } catch {
    // tabela ainda não existe — segue sem bloquear pra não travar a UX
  }

  if (!hasMembership) {
    // Checar se é um cliente tentando acessar a área do escritório
    try {
      const { data: clientAccess } = await supabase
        .from('client_access')
        .select('id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .limit(1)
        .returns<Array<{ id: string }>>();

      if (clientAccess && clientAccess.length > 0) {
        // É um cliente — redireciona pro portal do cliente, não pro onboarding
        redirect('/cliente');
      }
    } catch {
      // tabela pode não existir
    }

    redirect('/onboarding/empresa');
  }

  // Busca o nome da empresa em uma query separada (evita problemas de
  // inferência de join sem Relationships definidas no Database type).
  let activeCompanyName: string | null = null;
  if (activeCompanyId) {
    try {
      const { data: companyRow } = await supabase
        .from('companies')
        .select('name')
        .eq('id', activeCompanyId)
        .single<{ name: string }>();
      activeCompanyName = companyRow?.name ?? null;
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex min-h-dvh bg-[var(--color-bg-canvas)]">
      <aside className="hidden w-[var(--layout-sidebar-width)] shrink-0 border-r border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:flex md:flex-col">
        <div className="flex h-[var(--layout-topbar-height)] items-center gap-2.5 border-b border-[var(--color-border-default)] px-6">
          <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
          <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Prumum
          </span>
        </div>
        <div className="flex-1 p-4">
          <SidebarNav />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[var(--layout-topbar-height)] items-center justify-between border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 md:px-8">
          <div className="flex items-center gap-3">
            <MobileDrawer />
            <span className="technical-label">{activeCompanyName ?? 'Painel'}</span>
          </div>
          <div className="flex items-center gap-2">
            <TimerWidget />
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}

