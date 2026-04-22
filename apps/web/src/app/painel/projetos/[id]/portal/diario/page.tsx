'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

/* ── helpers ─────────────────────────────────────────────── */

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseLocalDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

function formatFullDate(iso: string) {
  return parseLocalDate(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatWeekday(iso: string) {
  const wd = parseLocalDate(iso).toLocaleDateString('pt-BR', { weekday: 'long' });
  return wd.charAt(0).toUpperCase() + wd.slice(1);
}

/* ── types ───────────────────────────────────────────────── */

type Entry = {
  id: string;
  title: string;
  content: string | null;
  visibility: string;
  entry_date: string;
  created_at: string;
};

type DateGroup = { date: string; items: Entry[] };

function groupByDate(entries: Entry[]): DateGroup[] {
  const map = new Map<string, Entry[]>();
  for (const e of entries) {
    const arr = map.get(e.entry_date);
    if (arr) arr.push(e);
    else map.set(e.entry_date, [e]);
  }
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
}

const visibilityOptions = [
  { value: '', label: 'Todos' },
  { value: 'internal', label: 'Interno' },
  { value: 'client', label: 'Visível p/ cliente' },
];

/**
 * Cores rotativas por data — fundo SÓLIDO 500 + texto branco nos date boxes,
 * igual ao pattern de ícones por tipo nas entregas.
 */
type DateColor = {
  /** Date box: fundo sólido forte */
  box: string; boxText: string;
  /** Badge pill: fundo sólido forte */
  badge: string; badgeText: string;
  /** Borda esquerda do card, bullet, chevron */
  accent: string;
  /** Tint sutil pro fundo expandido */
  tint: string;
};

const dateColorPalette: DateColor[] = [
  // azul
  { box: 'var(--color-chip-info-fg)', boxText: 'var(--color-text-inverse)', badge: 'var(--color-chip-info-fg)', badgeText: 'var(--color-text-inverse)', accent: 'var(--color-chip-info-fg)', tint: 'var(--color-chip-info-bg)' },
  // verde
  { box: 'var(--color-chip-success-fg)', boxText: 'var(--color-text-inverse)', badge: 'var(--color-chip-success-fg)', badgeText: 'var(--color-text-inverse)', accent: 'var(--color-chip-success-fg)', tint: 'var(--color-chip-success-bg)' },
  // âmbar
  { box: 'var(--color-chip-warning-fg)', boxText: 'var(--color-text-inverse)', badge: 'var(--color-chip-warning-fg)', badgeText: 'var(--color-text-inverse)', accent: 'var(--color-chip-warning-fg)', tint: 'var(--color-chip-warning-bg)' },
  // vermelho
  { box: 'var(--color-chip-error-fg)', boxText: 'var(--color-text-inverse)', badge: 'var(--color-chip-error-fg)', badgeText: 'var(--color-text-inverse)', accent: 'var(--color-chip-error-fg)', tint: 'var(--color-chip-error-bg)' },
  // terracotta
  { box: 'var(--color-chip-accent-fg)', boxText: 'var(--color-text-inverse)', badge: 'var(--color-chip-accent-fg)', badgeText: 'var(--color-text-inverse)', accent: 'var(--color-chip-accent-fg)', tint: 'var(--color-chip-accent-bg)' },
];

const todayColor: DateColor = {
  box: 'var(--color-brand-primary)', boxText: 'var(--color-text-inverse)',
  badge: 'var(--color-brand-primary)', badgeText: 'var(--color-text-inverse)',
  accent: 'var(--color-brand-primary)',
  tint: 'var(--color-chip-neutral-bg)',
};

/* ── page ────────────────────────────────────────────────── */

export default function DiarioPage() {
  const { id } = useParams<{ id: string }>();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: entries, isLoading: loadingEntries } = trpc.portalJournal.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const toggleVis = trpc.portalJournal.update.useMutation({
    onSuccess: () => utils.portalJournal.list.invalidate(),
  });
  const deleteMut = trpc.portalJournal.delete.useMutation({
    onSuccess: () => utils.portalJournal.list.invalidate(),
  });

  const todayStr = useMemo(() => localToday(), []);

  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{ id: string; current: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);

  /* filter → group → paginate dates */
  const filtered = useMemo(() => {
    if (!entries) return [];
    let r = entries;
    if (visFilter) r = r.filter((e) => e.visibility === visFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((e) => e.title.toLowerCase().includes(q) || (e.content ?? '').toLowerCase().includes(q));
    }
    return r;
  }, [entries, visFilter, search]);

  const allGroups = useMemo(() => groupByDate(filtered), [filtered]);

  useEffect(() => { setPage(1); }, [search, visFilter]);

  const totalDatePages = Math.max(1, Math.ceil(allGroups.length / perPage));
  const paginatedGroups = allGroups.slice((page - 1) * perPage, page * perPage);

  const isLoading = !companyId || loadingEntries;

  /* actions */
  function toggle(date: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  }

  function handleToggleVis(entryId: string, current: string) {
    setConfirmToggle({ id: entryId, current });
  }
  function confirmVis() {
    if (!companyId || !confirmToggle) return;
    toggleVis.mutate(
      { id: confirmToggle.id, companyId, visibility: confirmToggle.current === 'client' ? 'internal' : 'client' },
      { onSettled: () => setConfirmToggle(null) },
    );
  }

  function handleDelete(entryId: string, title: string) {
    setConfirmDelete({ id: entryId, title });
  }
  function confirmDel() {
    if (!companyId || !confirmDelete) return;
    setDeletingId(confirmDelete.id);
    deleteMut.mutate(
      { id: confirmDelete.id, companyId },
      { onSettled: () => { setDeletingId(null); setConfirmDelete(null); } },
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      {/* breadcrumb + voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Diário</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      {/* header */}
      <Reveal delay={40}>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Diário</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Diário do projeto
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Registros de decisões, alinhamentos e observações do projeto.
            </p>
          </div>
          <Link
            href={`/painel/projetos/${id}/portal/diario/novo`}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Novo
          </Link>
        </header>
      </Reveal>

      {/* filtros */}
      {!isLoading && entries && entries.length > 0 && (
        <Reveal delay={60}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '180px' }}>
              <Select value={visFilter} onChange={setVisFilter} options={visibilityOptions} placeholder="Todos" />
            </div>
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
              <Input placeholder="Buscar por título ou conteúdo…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </Reveal>
      )}

      {/* loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] px-5 py-3.5">
              <div className="h-10 w-10 animate-pulse rounded-[var(--radius-md)]" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 8%, white)' }} />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="h-4 w-44 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-3.5 w-3.5 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* vazio */}
      {!isLoading && entries && entries.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-brand-accent)]/20 bg-[color-mix(in_oklab,var(--color-brand-accent)_2%,var(--color-bg-surface))] py-20 text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: 'color-mix(in oklab, var(--color-chip-accent-fg) 10%, transparent)', color: 'var(--color-chip-accent-fg)' }}
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
              <path d="M4 2h9l4 4v12H4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M13 2v4h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M7 10h6M7 13h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[var(--color-text-secondary)]">Nenhum registro no diário ainda.</p>
          <Link
            href={`/painel/projetos/${id}/portal/diario/novo`}
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
          >
            Adicionar primeiro registro
          </Link>
        </div>
      )}

      {/* filtro sem resultado */}
      {!isLoading && entries && entries.length > 0 && allGroups.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum registro encontrado com esses filtros.</p>
        </div>
      )}

      {/* accordion por data */}
      {!isLoading && paginatedGroups.length > 0 && (
        <div className="flex flex-col gap-2">
          {paginatedGroups.map((group, groupIdx) => {
            const isOpen = expanded.has(group.date);
            const isToday = group.date === todayStr;
            const palette = isToday ? todayColor : dateColorPalette[groupIdx % dateColorPalette.length]!;

            return (
              <div
                key={group.date}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] transition-all"
                style={
                  isToday
                    ? {
                        borderColor: 'color-mix(in oklab, var(--color-brand-primary) 40%, transparent)',
                        boxShadow: '0 0 12px -4px color-mix(in oklab, var(--color-brand-primary) 20%, transparent)',
                      }
                    : undefined
                }
              >
                {/* header clicável */}
                <button
                  type="button"
                  onClick={() => toggle(group.date)}
                  className="flex w-full items-center gap-2.5 px-3 py-3 text-left transition-colors hover:bg-[var(--color-bg-surface-subtle)] sm:gap-3 sm:px-5 sm:py-3.5"
                  style={isOpen ? { backgroundColor: palette.tint } : undefined}
                >
                  <div
                    className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)]"
                    style={{ backgroundColor: palette.box, color: palette.boxText }}
                  >
                    <span className="text-[15px] font-bold leading-none">
                      {parseLocalDate(group.date).getDate()}
                    </span>
                    <span className="text-[8px] font-semibold uppercase leading-none tracking-[0.06em]">
                      {parseLocalDate(group.date).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)] sm:text-[14px]">
                      {isToday && <span className="mr-1.5" style={{ color: palette.accent }}>Hoje —</span>}
                      {formatFullDate(group.date)}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-tertiary)]">
                      {formatWeekday(group.date)}
                      {group.items.length > 0 && (
                        <span
                          className="inline-flex items-center rounded-[var(--radius-full)] px-1.5 py-px text-[10px] font-semibold"
                          style={{ backgroundColor: palette.badge, color: palette.badgeText }}
                        >
                          {group.items.length} registro{group.items.length !== 1 ? 's' : ''}
                        </span>
                      )}
                    </p>
                  </div>

                  <svg
                    viewBox="0 0 12 12"
                    className={`h-3.5 w-3.5 shrink-0 transition-all duration-200 ${isOpen ? 'rotate-90' : 'text-[var(--color-text-tertiary)]'}`}
                    style={isOpen ? { color: palette.accent } : undefined}
                    fill="none"
                  >
                    <path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {/* conteúdo expandido */}
                <div
                  className="grid transition-[grid-template-rows] duration-200 ease-out"
                  style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden">
                    <div
                      className="border-t border-[var(--color-border-default)] px-3 pb-4 pt-3 flex flex-col gap-3 sm:px-5 sm:pb-5 sm:pt-4"
                      style={{ backgroundColor: palette.tint }}
                    >
                      {/* registros existentes */}
                      {group.items.map((entry) => (
                        <div
                          key={entry.id}
                          className="group/entry rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 transition-all"
                          style={{ borderLeftColor: palette.accent, borderLeftWidth: '3px', opacity: 1 }}
                          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `inset 3px 0 0 ${palette.accent}, var(--shadow-sm)`; }}
                          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = ''; }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="flex items-center gap-2 text-[14px] font-medium leading-snug text-[var(--color-text-primary)]">
                              <svg viewBox="0 0 6 6" className="h-1.5 w-1.5 shrink-0"><circle cx="3" cy="3" r="3" fill={palette.accent} /></svg>
                              {entry.title}
                            </h4>
                            <div className="flex shrink-0 items-center gap-1">
                              {/* visibilidade */}
                              <button
                                type="button"
                                onClick={() => handleToggleVis(entry.id, entry.visibility)}
                                disabled={toggleVis.isPending}
                                title={entry.visibility === 'client' ? 'Tornar interno' : 'Tornar visível p/ cliente'}
                                className="transition-transform hover:scale-105 disabled:opacity-50"
                              >
                                {entry.visibility === 'client' ? (
                                  <span className="inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-[var(--color-success-100)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-success-700)]">
                                    <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none"><path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    Cliente
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-[var(--radius-full)] px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 15%, white)', color: 'var(--color-brand-accent)' }}>
                                    <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none"><path d="M1 4h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                                    Interno
                                  </span>
                                )}
                              </button>

                              {/* editar */}
                              <Link
                                href={`/painel/projetos/${id}/portal/diario/${entry.id}/editar`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] opacity-0 transition-all hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] group-hover/entry:opacity-100"
                                title="Editar"
                              >
                                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                                  <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </Link>

                              {/* excluir */}
                              <button
                                type="button"
                                onClick={() => handleDelete(entry.id, entry.title)}
                                disabled={deletingId === entry.id}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-all hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50 ${deletingId === entry.id ? '' : 'opacity-0 group-hover/entry:opacity-100'}`}
                                title="Excluir"
                              >
                                {deletingId === entry.id ? (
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
                          {entry.content && (
                            <p className="mt-1.5 whitespace-pre-line text-[13px] leading-[1.6] text-[var(--color-text-secondary)]">
                              {entry.content}
                            </p>
                          )}
                          {/* Label "adicionada em" quando criado em data diferente */}
                          {entry.created_at.slice(0, 10) !== entry.entry_date && (
                            <p className="mt-2 text-[11px] italic text-[var(--color-text-tertiary)]">
                              adicionada em {parseLocalDate(entry.created_at.slice(0, 10)).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                      ))}

                      {/* formulário inline */}
                      {companyId && (
                        <InlineJournalForm
                          companyId={companyId}
                          projectId={id}
                          entryDate={group.date}
                          hasEntries={group.items.length > 0}
                          accentColor={palette.accent}
                          onCreated={() => utils.portalJournal.list.invalidate()}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* paginação por data */}
      {!isLoading && allGroups.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-4">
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

            {Array.from({ length: totalDatePages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalDatePages || Math.abs(p - page) <= 1)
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
              onClick={() => setPage((p) => Math.min(totalDatePages, p + 1))}
              disabled={page === totalDatePages}
              className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
            >
              Próximo
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" fill="none">
                <path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[12px] text-[var(--color-text-tertiary)]">
              {(page - 1) * perPage + 1}–{Math.min(page * perPage, allGroups.length)} de {allGroups.length} data{allGroups.length !== 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-[var(--color-text-tertiary)]">Por página:</span>
              {[5, 10, 20].map((n) => (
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

      {/* modal visibilidade */}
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
                    ? 'color-mix(in oklab, var(--color-brand-accent) 15%, white)' : 'var(--color-success-100)',
                  color: confirmToggle.current === 'client' ? 'var(--color-brand-accent)' : 'var(--color-success-700)',
                }}
              >
                {confirmToggle.current === 'client' ? (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" transform="rotate(45 8 8)" /></svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">Alterar visibilidade</h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  {confirmToggle.current === 'client'
                    ? 'Este registro ficará visível apenas internamente. O cliente não terá mais acesso.'
                    : 'Este registro ficará visível para o cliente no portal do projeto.'}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmToggle(null)} disabled={toggleVis.isPending}>Cancelar</Button>
              <Button size="sm" onClick={confirmVis} disabled={toggleVis.isPending}>
                {toggleVis.isPending ? 'Alterando…' : confirmToggle.current === 'client' ? 'Tornar interno' : 'Tornar visível'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* modal exclusão */}
      {confirmDelete && (
        <DeleteConfirmModal
          title={confirmDelete.title}
          deleting={deletingId === confirmDelete.id}
          onConfirm={confirmDel}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

/* ── formulário inline ───────────────────────────────────── */

function InlineJournalForm({
  companyId,
  projectId,
  entryDate,
  hasEntries,
  accentColor,
  onCreated,
}: {
  companyId: string;
  projectId: string;
  entryDate: string;
  hasEntries: boolean;
  accentColor: string;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [error, setError] = useState<string | null>(null);

  const create = trpc.portalJournal.create.useMutation({
    onSuccess: () => {
      setTitle('');
      setContent('');
      setVisibility('internal');
      setError(null);
      onCreated();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) { setError('Título precisa ter ao menos 2 caracteres.'); return; }
    setError(null);
    create.mutate({
      companyId,
      projectId,
      title: title.trim(),
      content: content.trim() || undefined,
      visibility,
      entryDate,
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className={`flex flex-col gap-3 rounded-[var(--radius-md)] border-2 border-dashed p-4 ${hasEntries ? 'mt-1' : ''}`}
      style={{
        borderColor: `${accentColor}40`,
        backgroundColor: `${accentColor}08`,
      }}
      noValidate
    >
      <Input
        placeholder="Título do registro…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        rows={3}
        placeholder="Detalhes, decisões, observações…"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <VisibilityToggle value={visibility} onChange={setVisibility} />
        <Button type="submit" size="sm" disabled={create.isPending}>
          {create.isPending ? 'Registrando…' : 'Registrar'}
        </Button>
      </div>
      {error && <p className="text-[12.5px] text-[var(--color-text-error)]">{error}</p>}
    </form>
  );
}

/* ── modal de exclusão ───────────────────────────────────── */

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
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
      <div
        className="mx-4 w-full max-w-[400px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">Excluir registro</h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Tem certeza que deseja excluir <span className="font-medium text-[var(--color-text-primary)]">{title}</span>? Essa ação não pode ser desfeita.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={deleting}>Cancelar</Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-60"
          >
            {deleting ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Excluindo…
              </>
            ) : 'Excluir'}
          </button>
        </div>
      </div>
    </div>
  );
}
