'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('prumum-theme') as Theme | null;
    const initial = saved === 'dark' ? 'dark' : 'light';
    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
    setMounted(true);
  }, []);

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('prumum-theme', next);
    document.documentElement.setAttribute('data-theme', next);
  }

  if (!mounted) return <div className="h-9 w-9" />;

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggle}
      className="relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full border border-[var(--color-border-default)] transition-colors duration-200"
      style={{ backgroundColor: isDark ? 'var(--color-brand-primary)' : 'var(--color-neutral-200)' }}
      title={isDark ? 'Modo claro' : 'Modo escuro'}
      aria-label="Alternar tema"
    >
      {/* Thumb */}
      <span
        className="pointer-events-none flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-[var(--shadow-sm)] transition-transform duration-200"
        style={{ transform: isDark ? 'translateX(26px)' : 'translateX(4px)' }}
      >
        {isDark ? (
          <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-brand-primary)]" fill="none">
            <path d="M10.5 6.5a5 5 0 0 1-5.5-5.5 5 5 0 1 0 5.5 5.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-warning-500)]" fill="none">
            <circle cx="6" cy="6" r="2" stroke="currentColor" strokeWidth="1.2" />
            <path d="M6 1v1.5M6 9.5V11M11 6H9.5M2.5 6H1M9.54 2.46L8.48 3.52M3.52 8.48l-1.06 1.06M9.54 9.54L8.48 8.48M3.52 3.52L2.46 2.46" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        )}
      </span>
    </button>
  );
}
