'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { PrumumMark } from '@/components/site/prumum-mark';

const sectionLinks = [
  { href: '', label: 'Visão geral' },
  { href: '/entregas', label: 'Entregas' },
  { href: '/diario', label: 'Diário' },
  { href: '/imagens', label: 'Imagens' },
  { href: '/compras', label: 'Compras' },
  { href: '/manual', label: 'Manual' },
  { href: '/obra', label: 'Obra' },
];

function isActiveSection(pathname: string, sectionHref: string, baseHref: string) {
  const fullHref = `${baseHref}${sectionHref}`;
  if (sectionHref === '') {
    // Overview is active only when exactly at the base route
    return pathname === baseHref;
  }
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
        <div className="mx-auto flex h-[var(--layout-topbar-height,56px)] w-full max-w-[1200px] items-center justify-between px-6">
          <Link href={baseHref} aria-label="Prumum" className="flex items-center gap-2.5">
            <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
            <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Prumum
            </span>
          </Link>
          <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)] sm:block">
            Acompanhamento de projeto
          </span>
        </div>
      </header>

      {/* Mobile section tabs — visible only on mobile */}
      <div
        className="overflow-x-auto border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:hidden"
        style={{ scrollbarWidth: 'none' }}
      >
        <nav className="flex min-w-max gap-1 px-4" aria-label="Seções">
          {sectionLinks.map((section) => {
            const active = isActiveSection(pathname, section.href, baseHref);
            return (
              <Link
                key={section.href}
                href={`${baseHref}${section.href}`}
                aria-current={active ? 'page' : undefined}
                className="whitespace-nowrap px-3 py-2.5 text-[13px] font-medium transition-colors"
                style={{
                  color: active
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-secondary)',
                  boxShadow: active
                    ? 'inset 0 -2px 0 var(--color-brand-accent)'
                    : 'none',
                }}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mx-auto flex w-full max-w-[1200px] gap-0 px-4 sm:px-6">
        {/* Sidebar — hidden on mobile */}
        <aside className="hidden w-52 shrink-0 pt-10 pr-8 md:block">
          <nav aria-label="Seções do portal">
            <ul className="flex flex-col gap-0.5">
              {sectionLinks.map((section) => {
                const active = isActiveSection(pathname, section.href, baseHref);
                return (
                  <li key={section.href}>
                    <Link
                      href={`${baseHref}${section.href}`}
                      aria-current={active ? 'page' : undefined}
                      className="group relative flex items-center rounded-[var(--radius-md)] px-3 py-2 text-[13.5px] transition-colors duration-150"
                      style={{
                        color: active
                          ? 'var(--color-text-primary)'
                          : 'var(--color-text-secondary)',
                        background: active
                          ? 'var(--color-bg-surface-subtle)'
                          : 'transparent',
                        fontWeight: active ? 500 : 400,
                      }}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-[var(--color-brand-primary)]"
                        />
                      )}
                      <span className="transition-colors group-hover:text-[var(--color-text-primary)]">
                        {section.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 py-6 sm:py-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
