'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  PROJECT_PRIORITY_LABELS,
  PROJECT_PRIORITY_OPTIONS,
  PROJECT_PRIORITY_TONES,
  PROJECT_TYPE_LABELS,
  PROJECT_TYPE_OPTIONS,
} from '@/lib/project-labels';

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_MAP: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string; dotColor: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho', dotColor: '#9ca3af' },
  active: { tone: 'success', label: 'Ativo', dotColor: 'var(--color-chip-success-fg)' },
  paused: { tone: 'warning', label: 'Pausado', dotColor: 'var(--color-chip-warning-fg)' },
  completed: { tone: 'info', label: 'Concluido', dotColor: 'var(--color-chip-info-fg)' },
  archived: { tone: 'neutral', label: 'Arquivado', dotColor: '#9ca3af' },
};

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'active', label: 'Ativo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Concluido' },
  { value: 'archived', label: 'Arquivado' },
];

const TYPE_FILTER_OPTIONS = [
  { value: '', label: 'Todos os tipos' },
  ...PROJECT_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
];

const PRIORITY_FILTER_OPTIONS = [
  { value: '', label: 'Todas as prioridades' },
  ...PROJECT_PRIORITY_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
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

export default function ProjetosPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: projects, isLoading: loadingProjects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: clients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  // Lookup de client_id -> nome
  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    clients?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [clients]);

  const { data: planInfo } = trpc.billing.getPlanInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const projectLimitReached = planInfo && planInfo.limits.maxProjects !== null && planInfo.usage.projects >= planInfo.limits.maxProjects;

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  useEffect(() => { setPage(1); }, [search, statusFilter, typeFilter, priorityFilter]);

  const filtered = useMemo(() => {
    if (!projects) return [];
    let result = projects;

    if (statusFilter) {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (typeFilter) {
      result = result.filter((p) => p.project_type === typeFilter);
    }

    if (priorityFilter) {
      result = result.filter((p) => p.priority === priorityFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => {
        const clientName = clientMap.get(p.client_id) ?? '';
        return (
          p.name.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [projects, statusFilter, typeFilter, priorityFilter, search, clientMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const isLoading = !companyId || loadingProjects;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            {/* Eyebrow accent */}
            <div className="flex items-center gap-3 mb-1">
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                Projetos
              </p>
            </div>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
              Projetos
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/painel/comodos"
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] sm:h-10"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
                <path d="M2 13h12M4 13V7l4-3 4 3v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M7 13v-3h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
              Cômodos
            </Link>
            <Link
              href="/painel/fases"
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] sm:h-10"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
                <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              Fases
            </Link>
            {projectLimitReached ? (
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
              <ButtonLink href="/painel/projetos/novo">
                <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Novo
              </ButtonLink>
            )}
          </div>
        </header>
      </Reveal>

      {/* Filtros */}
      {!isLoading && projects && projects.length > 0 && (
        <Reveal delay={40}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '180px' }}>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTER_OPTIONS}
                placeholder="Todos"
              />
            </div>
            <div style={{ width: '180px' }}>
              <Select
                value={typeFilter}
                onChange={setTypeFilter}
                options={TYPE_FILTER_OPTIONS}
                placeholder="Todos os tipos"
              />
            </div>
            <div style={{ width: '200px' }}>
              <Select
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={PRIORITY_FILTER_OPTIONS}
                placeholder="Todas as prioridades"
              />
            </div>
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
              <Input
                placeholder="Buscar por projeto ou cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </Reveal>
      )}

      {/* Counter pill */}
      {!isLoading && projects && projects.length > 0 && (
        <Reveal delay={60}>
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            <span
              className="inline-flex items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: 'color-mix(in oklab, var(--color-chip-accent-fg) 10%, transparent)', color: 'var(--color-chip-accent-fg)' }}
            >
              {filtered.length} projeto{filtered.length !== 1 ? 's' : ''}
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
              {/* Status dot skeleton */}
              <div className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && projects && projects.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          {/* Icon */}
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ backgroundColor: '#2F3A4A14' }}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: '#2F3A4A' }}>
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
              Nenhum projeto cadastrado
            </p>
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Crie seu primeiro projeto para comecar a organizar materiais, diarios e compras.
            </p>
          </div>
          <ButtonLink href="/painel/projetos/novo">Criar primeiro projeto</ButtonLink>
        </div>
      )}

      {/* Filtro sem resultados */}
      {!isLoading && projects && projects.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum projeto encontrado com esses filtros.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div role="list" className="flex flex-col gap-2">
          {paginated.map((project, index) => {
            const badge = STATUS_MAP[project.status as ProjectStatus] ?? STATUS_MAP.draft;
            const clientName = clientMap.get(project.client_id) ?? '';
            const dueDate = formatDate(project.due_at);
            return (
              <Reveal key={project.id} delay={index * 20}>
                <Link
                  href={`/painel/projetos/${project.id}`}
                  role="listitem"
                  className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                >
                  {/* Status dot */}
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: badge.dotColor }}
                    title={badge.label}
                  />

                  {/* Content */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="min-w-0 truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                      {project.name}
                    </span>
                    <div className="flex items-center gap-1.5 text-[13px]">
                      {clientName && (
                        <span className="flex items-center gap-1 truncate text-[var(--color-text-secondary)]">
                          <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" fill="none" style={{ color: 'var(--color-chip-success-fg)' }}>
                            <circle cx="6" cy="4" r="2" stroke="currentColor" strokeWidth="1" />
                            <path d="M2 11c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                          </svg>
                          <span className="truncate">{clientName}</span>
                        </span>
                      )}
                      {clientName && dueDate && (
                        <span className="hidden text-[var(--color-text-tertiary)] sm:inline">·</span>
                      )}
                      {dueDate && (
                        <span className="hidden text-[var(--color-text-tertiary)] sm:inline">
                          Prazo: {dueDate}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Badge + chevron */}
                  <div className="flex shrink-0 items-center gap-2">
                    {project.project_type && (
                      <Badge tone="neutral">
                        {PROJECT_TYPE_LABELS[project.project_type] ?? project.project_type}
                      </Badge>
                    )}
                    {project.priority && project.priority !== 'medium' && (
                      <Badge tone={PROJECT_PRIORITY_TONES[project.priority] ?? 'neutral'}>
                        {PROJECT_PRIORITY_LABELS[project.priority] ?? project.priority}
                      </Badge>
                    )}
                    <Badge tone={badge.tone}>{badge.label}</Badge>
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
            <span className="text-[12px] text-[var(--color-text-tertiary)]">{(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} de {filtered.length} projeto{filtered.length !== 1 ? 's' : ''}</span>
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
                  Seu plano permite até {planInfo!.limits.maxProjects} projeto{planInfo!.limits.maxProjects! > 1 ? 's' : ''}.
                  Faça upgrade para criar mais projetos e desbloquear funcionalidades.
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
