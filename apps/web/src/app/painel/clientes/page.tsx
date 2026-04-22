'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* -- helpers -------------------------------------------------------- */

const avatarColors = [
  '#2F3A4A', // brand-primary
  'var(--color-chip-info-fg)', // info
  'var(--color-chip-success-fg)', // success
  'var(--color-chip-warning-fg)', // warning
  'var(--color-chip-error-fg)', // error
  'var(--color-chip-accent-fg)', // accent
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
];

function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
    >
      {children}
    </Link>
  );
}

/* -- page ----------------------------------------------------------- */

export default function ClientesPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: clients, isLoading: loadingClients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: planInfo } = trpc.billing.getPlanInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const clientLimitReached = planInfo && planInfo.limits.maxClients !== null && planInfo.usage.clients >= planInfo.limits.maxClients;

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  useEffect(() => { setPage(1); }, [search, statusFilter]);

  const filtered = useMemo(() => {
    if (!clients) return [];
    let result = clients;

    if (statusFilter) {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q) ||
        (c.document ?? '').includes(q),
      );
    }

    return result;
  }, [clients, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const isLoading = !companyId || loadingClients;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            {/* Eyebrow accent */}
            <div className="flex items-center gap-3 mb-1">
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                Clientes
              </p>
            </div>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
              Clientes
            </h1>
          </div>
          {clientLimitReached ? (
            <button
              type="button"
              onClick={() => setShowUpgradeModal(true)}
              className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Novo
            </button>
          ) : (
            <ButtonLink href="/painel/clientes/novo">
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Novo
            </ButtonLink>
          )}
        </header>
      </Reveal>

      {/* Filtros */}
      {!isLoading && clients && clients.length > 0 && (
        <Reveal delay={40}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '160px' }}>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTER_OPTIONS}
                placeholder="Todos"
              />
            </div>
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '360px' }}>
              <Input
                placeholder="Buscar por nome, CPF, e-mail ou telefone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </Reveal>
      )}

      {/* Counter pill */}
      {!isLoading && clients && clients.length > 0 && (
        <Reveal delay={60}>
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            <span
              className="inline-flex items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: 'color-mix(in oklab, var(--color-chip-accent-fg) 10%, transparent)', color: 'var(--color-chip-accent-fg)' }}
            >
              {filtered.length} cliente{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2"
            >
              {/* Avatar skeleton */}
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-1 flex-col gap-1.5">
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
          {/* Icon */}
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--color-chip-success-bg)' }}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: 'var(--color-chip-success-fg)' }}>
              <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
              <path d="M4 21c0-3.87 3.13-7 7-7h2c3.87 0 7 3.13 7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
              Nenhum cliente cadastrado
            </p>
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Cadastre seu primeiro cliente para associar projetos e compartilhar o portal.
            </p>
          </div>
          <ButtonLink href="/painel/clientes/novo">Cadastrar primeiro cliente</ButtonLink>
        </div>
      )}

      {/* Filtro sem resultados */}
      {!isLoading && clients && clients.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum cliente encontrado com esses filtros.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div role="list" className="flex flex-col gap-2">
          {paginated.map((client, index) => {
            const color = avatarColors[index % avatarColors.length]!;
            return (
              <Reveal key={client.id} delay={index * 20}>
                <Link
                  href={`/painel/clientes/${client.id}/editar`}
                  role="listitem"
                  className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                >
                  {/* Avatar */}
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white"
                    style={{ backgroundColor: color }}
                  >
                    {getInitials(client.name)}
                  </div>

                  {/* Content */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="min-w-0 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
                      {client.name}
                    </span>
                    <div className="hidden flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-[var(--color-text-secondary)] sm:flex">
                      {client.email && (
                        <span className="flex items-center gap-1">
                          <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-text-tertiary)]" fill="none">
                            <rect x="1" y="2.5" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1" />
                            <path d="M1 4l5 3 5-3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          {client.email}
                        </span>
                      )}
                      {client.phone && (
                        <span className="flex items-center gap-1">
                          <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-text-tertiary)]" fill="none">
                            <path d="M4.5 1.5h3v9h-3z" rx="1" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
                            <path d="M5.5 9h1" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                          </svg>
                          {client.phone}
                        </span>
                      )}
                      {client.document && !client.email && !client.phone && (
                        <span>{client.document}</span>
                      )}
                    </div>
                  </div>

                  {/* Badge + chevron */}
                  <div className="flex shrink-0 items-center gap-3">
                    <Badge tone={client.status === 'active' ? 'success' : 'neutral'}>
                      {client.status === 'active' ? 'ativo' : 'inativo'}
                    </Badge>
                    <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-text-tertiary)]" aria-hidden="true">
                      <path d="M4 2.5l3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {!isLoading && filtered.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-4">
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none"><path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Anterior
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="contents">
                  {idx > 0 && arr[idx - 1]! < p - 1 && <span className="px-0.5 text-[12px] text-[var(--color-text-tertiary)]">…</span>}
                  <button type="button" onClick={() => setPage(p)} className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-[var(--radius-md)] px-1.5 text-[13px] font-medium transition-colors ${p === page ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{p}</button>
                </span>
              ))}

            <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              Próximo
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" fill="none"><path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[12px] text-[var(--color-text-tertiary)]">{(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} de {filtered.length} cliente{filtered.length !== 1 ? 's' : ''}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-[var(--color-text-tertiary)]">Por página:</span>
              {[5, 10, 20, 50].map((n) => (
                <button key={n} type="button" onClick={() => { setPerPage(n); setPage(1); }} className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium transition-colors ${n === perPage ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de upgrade */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]" style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-warning-bg)', color: 'var(--color-chip-warning-fg)' }}>
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
                  <path d="M10 2l2.5 5 5.5.8-4 3.9 1 5.3-5-2.6-5 2.6 1-5.3-4-3.9 5.5-.8L10 2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Limite atingido
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Seu plano permite até {planInfo!.limits.maxClients} cliente{planInfo!.limits.maxClients! > 1 ? 's' : ''} ativo{planInfo!.limits.maxClients! > 1 ? 's' : ''}.
                  Faça upgrade para cadastrar mais clientes e desbloquear funcionalidades.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowUpgradeModal(false)}>
                Cancelar
              </Button>
              <Link
                href="/painel/configuracoes"
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
              >
                Fazer upgrade
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
