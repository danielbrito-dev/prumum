'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { PrumumMark } from '@/components/site/prumum-mark';
import { SidebarNav } from './sidebar-nav';

export function MobileDrawer() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Fecha o drawer ao mudar de rota
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Bloqueia scroll do body enquanto o drawer está aberto
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [open]);

  return (
    <>
      {/* Botão hamburger — visível apenas no mobile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
        aria-label="Abrir menu"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M3 5h14M3 10h14M3 15h14"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-xl transition-transform duration-200 ease-in-out md:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!open}
      >
        {/* Cabeçalho do drawer: logo + botão fechar */}
        <div className="flex h-[var(--layout-topbar-height)] items-center justify-between border-b border-[var(--color-border-default)] px-6">
          <div className="flex items-center gap-2.5">
            <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
            <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Prumum
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
            aria-label="Fechar menu"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Navegação */}
        <div className="flex-1 overflow-y-auto p-4">
          <SidebarNav />
        </div>
      </div>
    </>
  );
}
