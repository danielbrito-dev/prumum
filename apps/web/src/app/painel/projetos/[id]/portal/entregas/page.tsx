'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button, ComboboxCreatable, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

const contentTypeMeta: Record<string, { label: string; bg: string; text: string; icon: React.ReactNode }> = {
  file: {
    label: 'Arquivo',
    bg: 'var(--color-neutral-200)',
    text: 'var(--color-neutral-600)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  image: {
    label: 'Imagem',
    bg: 'var(--color-info-100)',
    text: 'var(--color-info-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  pdf: {
    label: 'PDF',
    bg: 'color-mix(in oklab, var(--color-error-500) 14%, white)',
    text: 'var(--color-error-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  spreadsheet: {
    label: 'Planilha',
    bg: 'var(--color-success-100)',
    text: 'var(--color-success-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 9h18M3 15h18M9 3v18" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  link: {
    label: 'Link',
    bg: 'var(--color-warning-100)',
    text: 'var(--color-warning-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M10 14l4-4M8.5 13.5l-2.3 2.3a2.1 2.1 0 0 0 3 3l2.3-2.3M12.5 10.5l2.3-2.3a2.1 2.1 0 0 1 3 3L15.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  rich_text: {
    label: 'Texto',
    bg: 'color-mix(in oklab, var(--color-brand-accent) 14%, white)',
    text: 'var(--color-brand-accent)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M4 7h16M4 12h10M4 17h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
};

const visibilityFilter = [
  { value: '', label: 'Todos' },
  { value: 'internal', label: 'Interno' },
  { value: 'client', label: 'Visível p/ cliente' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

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

export default function EntregasPage() {
  const { id } = useParams<{ id: string }>();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: deliveries, isLoading: loadingDeliveries } = trpc.portalDeliveries.list.useQuery(
    { projectId: id, companyId: companyId!, sectionType: 'deliveries' },
    { enabled: !!companyId },
  );

  const { data: assetCounts } = trpc.portalDeliveryAssets.countByDelivery.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const toggleVisibility = trpc.portalDeliveries.update.useMutation({
    onSuccess: () => utils.portalDeliveries.list.invalidate(),
  });

  const deleteDelivery = trpc.portalDeliveries.delete.useMutation({
    onSuccess: () => utils.portalDeliveries.list.invalidate(),
  });

  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{ id: string; current: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  const filtered = useMemo(() => {
    if (!deliveries) return [];
    let result = deliveries;

    if (visFilter) {
      result = result.filter((d) => d.visibility === visFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((d) =>
        d.title.toLowerCase().includes(q) ||
        (d.category ?? '').toLowerCase().includes(q)
      );
    }

    return result;
  }, [deliveries, visFilter, search]);

  // Reset page quando filtros mudam
  useEffect(() => { setPage(1); }, [search, visFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const isLoading = !companyId || loadingDeliveries;

  function handleToggleVisibility(itemId: string, current: string) {
    setConfirmToggle({ id: itemId, current });
  }

  function confirmVisibilityChange() {
    if (!companyId || !confirmToggle) return;
    toggleVisibility.mutate(
      {
        id: confirmToggle.id,
        companyId,
        visibility: confirmToggle.current === 'client' ? 'internal' : 'client',
      },
      { onSettled: () => setConfirmToggle(null) },
    );
  }

  function handleDelete(itemId: string, title: string) {
    setConfirmDelete({ id: itemId, title });
  }

  function confirmDeleteAction() {
    if (!companyId || !confirmDelete) return;
    setDeletingId(confirmDelete.id);
    deleteDelivery.mutate(
      { id: confirmDelete.id, companyId },
      { onSettled: () => { setDeletingId(null); setConfirmDelete(null); } },
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Entregas</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden sm:inline">Voltar ao projeto</span>
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      <Reveal delay={40}>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Entregas</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Entregas do projeto
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Materiais e documentos organizados por categoria. Defina a visibilidade de cada item.
            </p>
          </div>
          <ButtonLink href={`/painel/projetos/${id}/portal/entregas/nova`}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">Nova entrega</span>
          </ButtonLink>
        </header>
      </Reveal>

      {/* Filtros */}
      {!isLoading && deliveries && deliveries.length > 0 && (
        <Reveal delay={60}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '180px' }}>
              <Select
                value={visFilter}
                onChange={setVisFilter}
                options={visibilityFilter}
                placeholder="Todos"
              />
            </div>
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
              <Input
                placeholder="Buscar por título ou categoria…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2"
            >
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && deliveries && deliveries.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <p className="text-[var(--color-text-secondary)]">Nenhuma entrega cadastrada ainda.</p>
          <ButtonLink href={`/painel/projetos/${id}/portal/entregas/nova`}>Adicionar primeira entrega</ButtonLink>
        </div>
      )}

      {/* Filtro sem resultado */}
      {!isLoading && deliveries && deliveries.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhuma entrega encontrada com esses filtros.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div role="list" className="flex flex-col gap-2">
          {paginated.map((item) => (
            <div
              key={item.id}
              role="listitem"
              className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {/* Ícone do tipo de conteúdo */}
                {(() => {
                  const meta = contentTypeMeta[item.content_type] ?? contentTypeMeta.file!;
                  return (
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                      style={{ backgroundColor: meta.bg, color: meta.text }}
                    >
                      {meta.icon}
                    </div>
                  );
                })()}

                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                      {item.title}
                    </span>
                    {item.category && (
                      <span
                        className="inline-flex shrink-0 items-center rounded-[var(--radius-full)] border border-[var(--color-brand-accent)]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
                        style={{ color: 'var(--color-brand-accent)' }}
                      >
                        {item.category}
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-1.5 text-[12.5px] text-[var(--color-text-tertiary)]">
                    {(contentTypeMeta[item.content_type] ?? contentTypeMeta.file!).label} · {formatDate(item.created_at)}
                    {(assetCounts?.[item.id] ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[var(--color-text-secondary)]">
                        ·
                        <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none">
                          <path d="M7.5 2L4 5.5a2.1 2.1 0 0 0 3 3L11 4.5a1.4 1.4 0 0 0-2-2L5 6.5a.7.7 0 0 0 1 1L9.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {assetCounts![item.id]}
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {/* Visibilidade como badge clicável */}
                <button
                  type="button"
                  onClick={() => handleToggleVisibility(item.id, item.visibility)}
                  disabled={toggleVisibility.isPending}
                  title={item.visibility === 'client' ? 'Tornar interno' : 'Tornar visível p/ cliente'}
                  className="transition-transform hover:scale-105 disabled:opacity-50"
                >
                  {item.visibility === 'client' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--color-success-100)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-success-700)]">
                      <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none">
                        <path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Cliente
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] px-2.5 py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 15%, white)',
                        color: 'var(--color-brand-accent)',
                      }}
                    >
                      <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none">
                        <path d="M1 4h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      Interno
                    </span>
                  )}
                </button>

                {/* Editar */}
                <Link
                  href={`/painel/projetos/${id}/portal/entregas/${item.id}/editar`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                  title="Editar"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                    <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>

                {/* Excluir */}
                <button
                  type="button"
                  onClick={() => handleDelete(item.id, item.title)}
                  disabled={deletingId === item.id}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                  title="Excluir"
                >
                  {deletingId === item.id ? (
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
                      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Paginação */}
      {!isLoading && filtered.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-4">
          {/* Linha 1: anterior · páginas · próximo */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
            >
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none">
                <path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Anterior
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="contents">
                  {idx > 0 && arr[idx - 1]! < p - 1 && (
                    <span className="px-0.5 text-[12px] text-[var(--color-text-tertiary)]">…</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPage(p)}
                    className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-[var(--radius-md)] px-1.5 text-[13px] font-medium transition-colors ${
                      p === page
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {p}
                  </button>
                </span>
              ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
            >
              Próximo
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" fill="none">
                <path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* Linha 2: contador + por página */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[12px] text-[var(--color-text-tertiary)]">
              {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} de {filtered.length} entrega{filtered.length !== 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-[var(--color-text-tertiary)]">Por página:</span>
              {[5, 10, 20, 50].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => { setPerPage(n); setPage(1); }}
                  className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium transition-colors ${
                    n === perPage
                      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                      : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmação de visibilidade */}
      {confirmToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
          <div
            className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
            style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
          >
            <div className="flex items-start gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: confirmToggle.current === 'client'
                    ? 'color-mix(in oklab, var(--color-brand-accent) 15%, white)'
                    : 'var(--color-success-100)',
                  color: confirmToggle.current === 'client'
                    ? 'var(--color-brand-accent)'
                    : 'var(--color-success-700)',
                }}
              >
                {confirmToggle.current === 'client' ? (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" transform="rotate(45 8 8)" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Alterar visibilidade
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  {confirmToggle.current === 'client'
                    ? 'Este item ficará visível apenas internamente. O cliente não terá mais acesso.'
                    : 'Este item ficará visível para o cliente no portal do projeto.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmToggle(null)}
                disabled={toggleVisibility.isPending}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={confirmVisibilityChange}
                disabled={toggleVisibility.isPending}
              >
                {toggleVisibility.isPending
                  ? 'Alterando…'
                  : confirmToggle.current === 'client'
                    ? 'Tornar interno'
                    : 'Tornar visível'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {confirmDelete && (
        <DeleteConfirmModal
          title={confirmDelete.title}
          deleting={deletingId === confirmDelete.id}
          onConfirm={confirmDeleteAction}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

function DeleteConfirmModal({
  title,
  deleting,
  onConfirm,
  onCancel,
}: {
  title: string;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState('');
  const matches = typed.trim().toLowerCase() === title.trim().toLowerCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
      <div
        className="mx-4 w-full max-w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
              Excluir entrega
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Essa ação não pode ser desfeita. Para confirmar, digite o nome da entrega abaixo:
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-3 py-2">
          <p className="font-[var(--font-mono)] text-[13px] text-[var(--color-text-primary)]">
            {title}
          </p>
        </div>

        <div className="mt-4">
          <input
            type="text"
            autoFocus
            placeholder="Digite o nome da entrega para confirmar"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-error-500)] focus:outline-none"
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancelar
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!matches || deleting}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-40 disabled:hover:bg-[var(--color-error-500)]"
          >
            {deleting ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Excluindo…
              </>
            ) : (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                  <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Excluir permanentemente
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
