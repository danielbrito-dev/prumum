'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  /* Fecha o menu ao navegar */
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  /* Fecha ao clicar fora */
  useEffect(() => {
    if (!mobileOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setMobileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mobileOpen]);

  /* Trava scroll do body quando menu aberto */
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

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
          {/* Hamburger — mobile only */}
          <button
            ref={buttonRef}
            type="button"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)] md:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {mobileOpen ? (
                /* X icon */
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                /* Hamburger icon */
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>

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
            className="group hidden h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-[13.5px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_90%,black)] sm:inline-flex"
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

      {/* Mobile menu panel */}
      <div
        ref={menuRef}
        className="overflow-hidden transition-[max-height] duration-300 ease-in-out md:hidden"
        style={{ maxHeight: mobileOpen ? '480px' : '0px' }}
      >
        <nav
          className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]"
          aria-label="Menu mobile"
        >
          <ul className="flex flex-col">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className="block px-6 py-3 text-[15px] transition-colors hover:bg-[var(--color-bg-subtle)]"
                    style={{
                      color: active
                        ? 'var(--color-text-primary)'
                        : 'var(--color-text-secondary)',
                      fontWeight: active ? 500 : 400,
                    }}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Separador */}
          <div className="mx-6 border-t border-[var(--color-border-default)]" />

          {/* Ações */}
          <div className="flex flex-col gap-2 px-6 py-4">
            <Link
              href="/cliente"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-[15px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
            >
              Área do cliente
            </Link>
            <Link
              href="/entrar"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-[15px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] text-[15px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_90%,black)]"
            >
              Criar conta grátis
              <svg
                viewBox="0 0 12 12"
                className="h-3 w-3"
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
        </nav>
      </div>
    </header>
  );
}
