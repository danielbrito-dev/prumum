'use client';

import { createBrowserSupabase } from '@/lib/supabase/browser';
import { ThemeToggle } from './theme-toggle';

interface AdminHeaderActionsProps {
  email: string;
}

export function AdminHeaderActions({ email }: AdminHeaderActionsProps) {
  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  return (
    <div className="flex items-center gap-3">
      <ThemeToggle />

      <span className="hidden text-[12px] text-[var(--color-text-tertiary)] sm:inline">{email}</span>

      <button
        type="button"
        onClick={handleSignOut}
        className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-error-500)]"
        title="Sair"
      >
        <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
          <path
            d="M5 2H3.5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 3.5 12H5M9.5 10L12 7l-2.5-3M12 7H5"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="hidden sm:inline">Sair</span>
      </button>
    </div>
  );
}
