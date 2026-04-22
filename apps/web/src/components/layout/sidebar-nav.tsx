'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';

type NavItem = {
  href: string;
  label: string;
  exact?: boolean;
  icon: React.ReactNode;
  color: string;
};

type NavGroup = {
  label: string | null;
  items: NavItem[];
  requiresAdmin?: boolean;
};

const navGroups: NavGroup[] = [
  {
    label: null,
    items: [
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
    ],
  },
  {
    label: 'Gestão',
    requiresAdmin: true,
    items: [
      {
        href: '/painel/gestao',
        label: 'Visão gerencial',
        icon: (
          <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <path d="M3 17V8M9 17V4M15 17V11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M2 17h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        ),
        color: '#b54747',
      },
    ],
  },
  {
    label: 'Operação',
    items: [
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
        href: '/painel/minhas-tarefas',
        label: 'Minhas tarefas',
        icon: (
          <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M6.5 10l2.5 2.5L14 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        color: '#c46a4a',
      },
      {
        href: '/painel/apontamentos',
        label: 'Apontamentos',
        icon: (
          <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10 5.5V10l3 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        color: '#6b8ca8',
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
    ],
  },
  {
    label: 'Financeiro',
    items: [
      {
        href: '/painel/financeiro',
        label: 'Financeiro',
        icon: (
          <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <path d="M3 6h14v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M3 6V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="1.4" />
            <path d="M7 10.5h6M7 13.5h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        ),
        color: '#2e7d5b',
      },
    ],
  },
  {
    label: 'Catálogo',
    items: [
      {
        href: '/painel/servicos',
        label: 'Serviços',
        icon: (
          <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <path d="M4 5h12M4 10h8M4 15h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="17" cy="10" r="1.6" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        ),
        color: '#c46a4a',
      },
    ],
  },
  {
    label: 'Time',
    items: [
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
    ],
  },
  {
    label: 'Sistema',
    items: [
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
    ],
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();

  const { data: me } = trpc.auth.me.useQuery();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const role = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  )?.role;
  const isAdmin = role === 'owner' || role === 'admin';

  const visibleGroups = navGroups.filter((g) => !g.requiresAdmin || isAdmin);

  return (
    <nav className="flex flex-col gap-5">
      {visibleGroups.map((group, gi) => (
        <div key={group.label ?? `group-${gi}`} className="flex flex-col gap-1">
          {group.label && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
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
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}

                <span
                  className="shrink-0 transition-colors duration-150"
                  style={{ color: active ? item.color : 'var(--color-text-tertiary)' }}
                >
                  {item.icon}
                </span>

                <span className="transition-colors duration-150 group-hover:text-[var(--color-text-primary)]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
