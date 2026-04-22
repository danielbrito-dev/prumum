import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import { AdminSidebarNav } from '@/components/admin-sidebar-nav';
import { AdminMobileDrawer } from '@/components/admin-mobile-drawer';
import { AdminHeaderActions } from '@/components/admin-header-actions';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Verificar superadmin
  const { data: profile } = await supabase
    .from('users')
    .select('is_superadmin')
    .eq('id', user.id)
    .single<{ is_superadmin: boolean }>();

  if (!profile?.is_superadmin) {
    // Não é admin — desloga e redireciona
    await supabase.auth.signOut();
    redirect('/login');
  }

  return (
    <div className="flex min-h-dvh bg-[var(--color-bg-canvas)]">
      {/* Sidebar — desktop */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:flex md:flex-col">
        <div className="flex h-14 items-center gap-2.5 border-b border-[var(--color-border-default)] px-6">
          <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Prumum
          </span>
          <span className="rounded-[var(--radius-full)] bg-[var(--color-error-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-error-700)]">
            ADMIN
          </span>
        </div>
        <div className="flex-1 p-4">
          <AdminSidebarNav />
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 md:px-8">
          <div className="flex items-center gap-3">
            <AdminMobileDrawer />
            <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--color-text-tertiary)] md:hidden">
              Admin
            </span>
          </div>
          <AdminHeaderActions email={user.email ?? ''} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
