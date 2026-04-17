'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  const resolved = theme === 'system' ? getSystemTheme() : theme;
  document.documentElement.setAttribute('data-theme', resolved);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  // Carregar preferência salva
  useEffect(() => {
    const saved = localStorage.getItem('prumum-theme') as Theme | null;
    const initial = saved ?? 'system';
    setTheme(initial);
    applyTheme(initial);
    setMounted(true);
  }, []);

  // Escutar mudanças do sistema quando em modo "system"
  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    function onChange() { applyTheme('system'); }
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  function cycleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    localStorage.setItem('prumum-theme', next);
    applyTheme(next);
  }

  // Evitar flash — não renderiza até montar
  if (!mounted) return <div className="h-9 w-9" />;

  const resolved = theme === 'system' ? getSystemTheme() : theme;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
      title={theme === 'light' ? 'Modo claro' : theme === 'dark' ? 'Modo escuro' : 'Seguindo sistema'}
      aria-label="Alternar tema"
    >
      {theme === 'system' ? (
        // Monitor icon
        <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
          <rect x="2" y="3" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M7 17h6M10 14v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      ) : resolved === 'dark' ? (
        // Moon icon
        <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
          <path d="M17.5 10.5a7.5 7.5 0 0 1-8-8 7.5 7.5 0 1 0 8 8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ) : (
        // Sun icon
        <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
          <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 2v2M10 16v2M18 10h-2M4 10H2M15.66 4.34l-1.42 1.42M5.76 14.24l-1.42 1.42M15.66 15.66l-1.42-1.42M5.76 5.76L4.34 4.34" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
