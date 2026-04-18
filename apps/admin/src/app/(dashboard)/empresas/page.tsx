'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const STATUS_BADGE: Record<string, { tone: 'success' | 'warning' | 'neutral' | 'error' | 'info'; label: string }> = {
  trial: { tone: 'neutral', label: 'Trial' },
  active: { tone: 'success', label: 'Ativo' },
  inactive: { tone: 'neutral', label: 'Inativo' },
  suspended: { tone: 'warning', label: 'Suspenso' },
  cancelled: { tone: 'error', label: 'Cancelado' },
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'trial', label: 'Trial' },
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'suspended', label: 'Suspenso' },
  { value: 'cancelled', label: 'Cancelado' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

type Company = {
  id: string;
  name: string;
  slug: string;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  plan: string;
  is_ambassador: boolean;
  created_at: string;
};

export default function EmpresasPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const { data, isLoading } = trpc.admin.listCompanies.useQuery({
    status: (statusFilter || undefined) as 'trial' | 'active' | 'inactive' | 'suspended' | 'cancelled' | undefined,
    search: search.trim() || undefined,
    limit: perPage,
    offset: (page - 1) * perPage,
  });

  useEffect(() => { setPage(1); }, [search, statusFilter]);

  const items = (data?.items ?? []) as unknown as Company[];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 h-[3px] w-8 rounded-full bg-[var(--color-brand-accent)]" />
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
            Empresas
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            {total} empresa{total !== 1 ? 's' : ''} cadastrada{total !== 1 ? 's' : ''}
          </p>
        </div>
      </header>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <div style={{ width: '160px' }}>
          <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} placeholder="Todos" />
        </div>
        <div className="flex-1" style={{ minWidth: '200px', maxWidth: '360px' }}>
          <Input placeholder="Buscar por nome…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && items.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhuma empresa encontrada.</p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && items.length > 0 && (
        <div className="flex flex-col gap-2">
          {items.map((company) => {
            const badge = STATUS_BADGE[company.status] ?? STATUS_BADGE.trial!;
            return (
              <Link
                key={company.id}
                href={`/empresas/${company.id}`}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3.5 transition-all hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">{company.name}</span>
                    {company.is_ambassador && (
                      <span className="shrink-0 rounded-[var(--radius-full)] bg-[var(--color-warning-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-warning-700)]">
                        Embaixador
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {company.cnpj ?? company.email ?? company.slug} · {formatDate(company.created_at)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" fill="none">
                    <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {!isLoading && total > perPage && (
        <div className="flex items-center justify-center gap-2 border-t border-[var(--color-border-default)] pt-4">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] disabled:opacity-30">
            Anterior
          </button>
          <span className="text-[12px] text-[var(--color-text-tertiary)]">{page} de {totalPages}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] disabled:opacity-30">
            Próximo
          </button>
        </div>
      )}
    </div>
  );
}
