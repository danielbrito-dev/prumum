'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  {
    href: '/',
    label: 'Dashboard',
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
    href: '/empresas',
    label: 'Empresas',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <path d="M3 17V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 9h2a2 2 0 0 1 2 2v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 17h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="6" y="6" width="2" height="2" rx="0.5" fill="currentColor" />
        <rect x="6" y="11" width="2" height="2" rx="0.5" fill="currentColor" />
        <rect x="10" y="6" width="0" height="0" rx="0" fill="none" />
      </svg>
    ),
    color: '#3b82f6',
  },
  {
    href: '/emails',
    label: 'Emails',
    icon: (
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
        <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 6l8 5 8-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#c46a4a',
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminSidebarNav() {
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
