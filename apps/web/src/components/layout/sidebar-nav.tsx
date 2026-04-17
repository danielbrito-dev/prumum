'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  {
    href: '/painel',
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
    href: '/painel/projetos',
    label: 'Projetos',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M10 2L3 6v8l7 4 7-4V6l-7-4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M10 18V10M10 10L3 6M10 10l7-4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
    color: '#3b82f6',
  },
  {
    href: '/painel/clientes',
    label: 'Clientes',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4 18c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: '#2e7d5b',
  },
  {
    href: '/painel/equipe',
    label: 'Equipe',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 17c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="14" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M14 13.5c2 0 3.5 1.5 3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: '#c58a1c',
  },
  {
    href: '/painel/configuracoes',
    label: 'Configurações',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10 1.5v2M10 16.5v2M18.5 10h-2M3.5 10h-2M16 4l-1.4 1.4M5.4 14.6L4 16M16 16l-1.4-1.4M5.4 5.4L4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    color: '#667085',
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const active = isActive(pathname, item.href, item.exact);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className="group relative flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-[13.5px] transition-all duration-150"
            style={{
              color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              backgroundColor: active ? 'var(--color-bg-surface-subtle)' : 'transparent',
              fontWeight: active ? 500 : 400,
            }}
          >
            {/* Active indicator */}
            {active && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
            )}

            {/* Icon */}
            <span
              className="shrink-0 transition-colors duration-150"
              style={{ color: active ? item.color : 'var(--color-text-tertiary)' }}
            >
              {item.icon}
            </span>

            {/* Label */}
            <span className="transition-colors duration-150 group-hover:text-[var(--color-text-primary)]">
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
