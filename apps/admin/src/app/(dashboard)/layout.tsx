import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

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
    <div className="min-h-dvh bg-[var(--color-bg-canvas)]">
      <header className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Prumum
            </span>
            <span className="rounded-[var(--radius-full)] bg-[var(--color-error-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-error-700)]">
              ADMIN
            </span>
          </div>
          <span className="text-[12px] text-[var(--color-text-tertiary)]">{user.email}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-6 py-8">{children}</main>
    </div>
  );
}
