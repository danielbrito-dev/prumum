'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { PrumumMark } from '@/components/site/prumum-mark';
import { ThemeToggle } from '@/components/layout/theme-toggle';

const sectionLinks = [
  {
    href: '',
    label: 'Visão geral',
    exact: true,
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <rect x="2" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
        <rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
        <rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
        <rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
    color: '#2F3A4A',
  },
  {
    href: '/fases',
    label: 'Fases',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M3 3h12l-2.5 3.5L15 10H3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M3 3v15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-success-fg)',
  },
  {
    href: '/entregas',
    label: 'Materiais',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M5 2h7l4 4v12H5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M12 2v4h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 11h4M8 14h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-error-fg)',
  },
  {
    href: '/diario',
    label: 'Diário',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <rect x="3" y="4" width="14" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M3 8h14" stroke="currentColor" strokeWidth="1.4" />
        <path d="M7 2v4M13 2v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-accent-fg)',
  },
  {
    href: '/imagens',
    label: 'Imagens',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <rect x="2" y="2" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="7" cy="7" r="1.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 14l4-4 3 3 2.5-2.5L18 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: 'var(--color-chip-info-fg)',
  },
  {
    href: '/compras',
    label: 'Compras',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M5 2L3 5v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V5l-2-3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M3 5h14" stroke="currentColor" strokeWidth="1.4" />
        <path d="M13 8a3 3 0 0 1-6 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-success-fg)',
  },
  {
    href: '/manual',
    label: 'Manual',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M4 16.5A2 2 0 0 1 6 15h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 2h11v16H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M7 6h6M7 9.5h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-warning-fg)',
  },
  {
    href: '/obra',
    label: 'Obra',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M2 17h16M4 17V9l6-5 6 5v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 17v-5h4v5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
    color: '#2F3A4A',
  },
];

function isActiveSection(pathname: string, sectionHref: string, baseHref: string, exact?: boolean) {
  const fullHref = `${baseHref}${sectionHref}`;
  if (exact || sectionHref === '') return pathname === fullHref || pathname === baseHref;
  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}

export default function ClienteProjectLayout({ children }: { children: React.ReactNode }) {
  const { projectId } = useParams<{ projectId: string }>();
  const pathname = usePathname();
  const baseHref = `/cliente/${projectId}`;

  return (
    <div className="min-h-dvh bg-[var(--color-bg-canvas)]">
      {/* Top header */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex h-[var(--layout-topbar-height,56px)] w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <Link href={baseHref} aria-label="Prumum" className="flex items-center gap-2.5">
            <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
            <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Prumum
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)] sm:block">
              Acompanhamento de projeto
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Mobile section tabs */}
      <div
        className="overflow-x-auto border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:hidden"
        style={{ scrollbarWidth: 'none' }}
      >
        <nav className="flex min-w-max gap-1 px-4" aria-label="Seções">
          {sectionLinks.map((section) => {
            const active = isActiveSection(pathname, section.href, baseHref, section.exact);
            return (
              <Link
                key={section.href}
                href={`${baseHref}${section.href}`}
                aria-current={active ? 'page' : undefined}
                className="whitespace-nowrap px-3 py-2.5 text-[13px] font-medium transition-colors"
                style={{
                  color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                  boxShadow: active ? `inset 0 -2px 0 ${section.color}` : 'none',
                }}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mx-auto flex w-full max-w-[1200px] gap-0 px-4 sm:px-6">
        {/* Sidebar — desktop only */}
        <aside className="hidden w-52 shrink-0 pt-10 pr-8 md:block">
          <nav aria-label="Seções do portal">
            <div className="flex flex-col gap-1">
              {sectionLinks.map((section) => {
                const active = isActiveSection(pathname, section.href, baseHref, section.exact);
                return (
                  <Link
                    key={section.href}
                    href={`${baseHref}${section.href}`}
                    aria-current={active ? 'page' : undefined}
                    className="group relative flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-[13.5px] transition-all duration-150"
                    style={{
                      color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                      backgroundColor: active ? 'var(--color-bg-surface-subtle)' : 'transparent',
                      fontWeight: active ? 500 : 400,
                    }}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                        style={{ backgroundColor: section.color }}
                      />
                    )}
                    <span
                      className="shrink-0 transition-colors duration-150"
                      style={{ color: active ? section.color : 'var(--color-text-tertiary)' }}
                    >
                      {section.icon}
                    </span>
                    <span className="transition-colors duration-150 group-hover:text-[var(--color-text-primary)]">
                      {section.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 py-6 sm:py-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
