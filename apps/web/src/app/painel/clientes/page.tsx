'use client';

import Link from 'next/link';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/**
 * Pill link that visually matches Button variant="primary".
 * Button does not support asChild/polymorphism, so we style the Link directly.
 */
function ButtonLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
}: {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]';

  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)] hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]'
      : 'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-default)] hover:bg-[var(--color-bg-surface-subtle)]';

  const sizeClass = size === 'sm' ? 'h-9 px-3 text-sm' : 'h-10 px-4 text-sm';

  return (
    <Link href={href} className={`${base} ${variantClass} ${sizeClass}`}>
      {children}
    </Link>
  );
}

export default function ClientesPage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const clientsQuery = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const isLoading = companiesQuery.isLoading || (!!companyId && clientsQuery.isLoading);
  const clients = clientsQuery.data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Page header */}
      <Reveal>
        <header className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Clientes</p>
            <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
              Clientes do escritório
            </h1>
          </div>
          <ButtonLink href="/painel/clientes/novo">Novo cliente</ButtonLink>
        </header>
      </Reveal>

      {/* Loading state */}
      {isLoading && (
        <Reveal delay={80}>
          <div className="flex flex-col">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="h-4 w-40 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                  <div className="h-3 w-56 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                </div>
                <div className="h-5 w-12 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* Empty state */}
      {!isLoading && clients.length === 0 && (
        <Reveal delay={80}>
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
            <p className="text-[var(--color-text-secondary)]">
              Nenhum cliente cadastrado ainda.
            </p>
            <ButtonLink href="/painel/clientes/novo" variant="secondary" size="sm">
              Cadastrar primeiro cliente
            </ButtonLink>
          </div>
        </Reveal>
      )}

      {/* Clients list */}
      {!isLoading && clients.length > 0 && (
        <Reveal delay={80}>
          <div role="list" className="border-t border-[var(--color-border-default)]">
            {clients.map((client, index) => (
              <Reveal key={client.id} delay={index * 40} as="div">
                <Link
                  href={`/painel/clientes/${client.id}/editar`}
                  role="listitem"
                  className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4 pl-0 transition-all duration-150 hover:pl-1"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-medium text-[var(--color-text-primary)]">
                      {client.name}
                    </span>
                    <span className="text-sm text-[var(--color-text-secondary)]">
                      {[client.email, client.phone].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={client.status === 'active' ? 'success' : 'neutral'}>
                      {client.status === 'active' ? 'ativo' : (client.status ?? 'inativo')}
                    </Badge>
                    <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-text-tertiary)]" aria-hidden="true">
                      <path d="M4 2.5l3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
