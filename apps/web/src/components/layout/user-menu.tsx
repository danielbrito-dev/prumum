'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';
import { createBrowserSupabase } from '@/lib/supabase/browser';

/* ── helpers ─────────────────────────────────────────────── */

const avatarColors = ['#2F3A4A', '#3b82f6', '#2e7d5b', '#c58a1c', '#c46a4a'];

function getAvatarColor(name: string) {
  const code = name.charCodeAt(0) || 0;
  return avatarColors[code % avatarColors.length]!;
}

function getInitial(name: string) {
  return (name.trim()[0] ?? '?').toUpperCase();
}

function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/* ── component ───────────────────────────────────────────── */

export function UserMenu() {
  const { data: me } = trpc.auth.me.useQuery();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const userName = me?.user?.name ?? '';
  const avatarUrl = (me?.user as { avatar_url?: string } | undefined)?.avatar_url;

  /* fecha ao clicar fora */
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  /* sign out */
  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    window.location.href = '/entrar';
  }

  if (!me) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-4 w-16 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 transition-colors hover:bg-[var(--color-bg-surface-subtle)]"
      >
        {/* avatar */}
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={userName}
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white"
            style={{ backgroundColor: getAvatarColor(userName) }}
          >
            {getInitial(userName)}
          </div>
        )}

        {/* nome */}
        <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
          {getFirstName(userName)}
        </span>

        {/* chevron */}
        <svg
          viewBox="0 0 12 12"
          className={`h-3 w-3 text-[var(--color-text-tertiary)] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          fill="none"
        >
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* dropdown */}
      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-1 w-48 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-lg)]"
          style={{ animation: 'prumum-fade-up 150ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
        >
          <div className="py-1">
            <Link
              href="/painel/perfil"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
            >
              <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
                <circle cx="7" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.1" />
                <path d="M2.5 12.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
              </svg>
              Meu perfil
            </Link>

            <div className="mx-3 my-1 border-t border-[var(--color-border-default)]" />

            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-error-500)]"
            >
              <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
                <path d="M5 2H3.5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 3.5 12H5M9.5 10L12 7l-2.5-3M12 7H5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Sair
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
