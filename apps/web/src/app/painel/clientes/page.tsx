'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, Input } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
    >
      {children}
    </Link>
  );
}

export default function ClientesPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: clients, isLoading: loadingClients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!clients) return [];
    if (!search.trim()) return clients;

    const q = search.toLowerCase();
    return clients.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      (c.phone ?? '').includes(q) ||
      (c.document ?? '').includes(q)
    );
  }, [clients, search]);

  const isLoading = !companyId || loadingClients;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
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

      {/* Filtro */}
      {!isLoading && clients && clients.length > 0 && (
        <Reveal delay={40}>
          <div style={{ maxWidth: '360px' }}>
            <Input
              placeholder="Buscar por nome, CPF, e-mail ou telefone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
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
      )}

      {/* Empty */}
      {!isLoading && clients && clients.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <p className="text-[var(--color-text-secondary)]">
            Nenhum cliente cadastrado ainda.
          </p>
          <ButtonLink href="/painel/clientes/novo">Cadastrar primeiro cliente</ButtonLink>
        </div>
      )}

      {/* Filtro sem resultados */}
      {!isLoading && clients && clients.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum cliente encontrado com essa busca.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div role="list" className="border-t border-[var(--color-border-default)]">
          {filtered.map((client) => (
            <Link
              key={client.id}
              href={`/painel/clientes/${client.id}/editar`}
              role="listitem"
              className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4 pl-0 transition-all duration-150 hover:pl-1"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-medium text-[var(--color-text-primary)]">
                  {client.name}
                </span>
                <span className="text-[13px] text-[var(--color-text-secondary)]">
                  {[
                    client.document,
                    client.email,
                    client.phone,
                  ].filter(Boolean).join(' · ')}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={client.status === 'active' ? 'success' : 'neutral'}>
                  {client.status === 'active' ? 'ativo' : 'inativo'}
                </Badge>
                <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-text-tertiary)]" aria-hidden="true">
                  <path d="M4 2.5l3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Contador */}
      {!isLoading && clients && clients.length > 0 && (
        <p className="text-[12px] text-[var(--color-text-tertiary)]">
          {filtered.length} de {clients.length} cliente{clients.length !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
