'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PrumumMark } from './prumum-mark';

const navItems = [
  { href: '/produto', label: 'Produto' },
  { href: '/para-quem-e', label: 'Para quem é' },
  { href: '/sobre', label: 'Sobre' },
  { href: '/contato', label: 'Contato' },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header
      className="sticky top-0 z-40 border-b border-[var(--color-border-default)] backdrop-blur-md"
      style={{ backgroundColor: 'color-mix(in oklab, var(--color-bg-canvas) 82%, transparent)' }}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-[1320px] items-center justify-between px-8">
        <Link href="/" aria-label="Prumum" className="flex items-center gap-2.5">
          <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
          <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Prumum
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primária">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="group relative py-6 text-[13.5px] transition-colors"
                style={{
                  color: active
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-secondary)',
                }}
              >
                <span className="transition-colors group-hover:text-[var(--color-text-primary)]">
                  {item.label}
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-[var(--color-brand-primary)] transition-transform duration-200 ease-out"
                  style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href="/cliente"
            className="hidden px-3 py-2 text-[13.5px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] sm:inline-flex"
          >
            Área do cliente
          </Link>
          <Link
            href="/entrar"
            className="hidden px-3 py-2 text-[13.5px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] sm:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="group inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-[13.5px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_90%,black)]"
          >
            Criar conta grátis
            <svg
              viewBox="0 0 12 12"
              className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              <path
                d="M3 6h6M6.5 3.5l2.5 2.5-2.5 2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
