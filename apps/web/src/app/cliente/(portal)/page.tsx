'use client';

import Link from 'next/link';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { PrumumMark } from '@/components/site/prumum-mark';

/* ── tipos ───────────────────────────────────────────────── */

type ClientEntry = {
  client: { id: string; name: string; company_id: string };
  company: { id: string; name: string };
};

type Project = {
  id: string;
  name: string;
  status: string;
  started_at: string | null;
  due_at: string | null;
};

type ClientDetail = {
  client: { id: string; name: string; email: string | null; phone: string | null; status: string };
  projects: Project[];
};

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; bg: string; icon: string }> = {
  draft:     { label: 'Rascunho',  color: '#667085', bg: '#F7F6F2', icon: '📝' },
  active:    { label: 'Ativo',     color: 'var(--color-chip-success-fg)', bg: 'var(--color-chip-success-bg)', icon: '🏗️' },
  paused:    { label: 'Pausado',   color: 'var(--color-chip-warning-fg)', bg: 'var(--color-chip-warning-bg)', icon: '⏸️' },
  completed: { label: 'Concluído', color: 'var(--color-chip-info-fg)', bg: 'var(--color-chip-info-bg)', icon: '✅' },
  archived:  { label: 'Arquivado', color: '#667085', bg: '#F7F6F2', icon: '📦' },
};

const CARD_ACCENTS = ['var(--color-chip-info-fg)', 'var(--color-chip-success-fg)', 'var(--color-chip-warning-fg)', 'var(--color-chip-accent-fg)', 'var(--color-chip-error-fg)'];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/* ── page ────────────────────────────────────────────────── */

export default function ClienteHome() {
  const { data: clientData, isLoading: loadingClients } = trpc.clientPortal.myClients.useQuery();

  const clients = (clientData ?? []) as unknown as ClientEntry[];
  const firstClient = clients[0] ?? null;

  const { data: clientDetail, isLoading: loadingDetail } = trpc.clientPortal.client.useQuery(
    { clientId: firstClient?.client.id! },
    { enabled: Boolean(firstClient) },
  );

  const detail = clientDetail as unknown as ClientDetail | undefined;
  const clientName = detail?.client.name ?? firstClient?.client.name;
  const companyName = firstClient?.company.name;
  const projects = detail?.projects ?? [];
  const isLoading = loadingClients || (Boolean(firstClient) && loadingDetail);

  return (
    <div className="min-h-dvh bg-[var(--color-bg-canvas)]">
      {/* Header */}
      <header className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex h-[var(--layout-topbar-height,56px)] w-full max-w-[960px] items-center justify-between px-4 sm:px-6 md:px-8">
          <div className="flex items-center gap-2.5">
            <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
            <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Prumum
            </span>
          </div>
          <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
            Portal do cliente
          </span>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[960px] px-4 py-8 flex flex-col gap-8 sm:px-6 sm:py-10 md:px-8 md:py-12 md:gap-10">
        {/* Welcome hero */}
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-8 md:p-10">
          {/* Decorative glow */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 opacity-20"
            style={{ background: 'radial-gradient(circle, var(--color-brand-accent), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                {companyName ?? 'Seu escritório'}
              </p>
            </div>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-[1.15] tracking-tight text-[var(--color-text-primary)] sm:text-[32px] md:text-[36px]">
              {clientName ? (
                <>Olá, <span className="text-[var(--color-brand-accent)]">{clientName}</span></>
              ) : 'Seus projetos'}
            </h1>
            <p className="mt-3 max-w-[480px] text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
              Acompanhe o andamento dos seus projetos, veja fotos da obra, materiais e muito mais.
            </p>
          </div>
        </div>

        {/* Section label */}
        <div className="flex items-center gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">
            Seus projetos
          </p>
          <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          {!isLoading && projects.length > 0 && (
            <span
              className="inline-flex items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: 'color-mix(in oklab, var(--color-chip-accent-fg) 10%, transparent)', color: 'var(--color-chip-accent-fg)' }}
            >
              {projects.length} projeto{projects.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border-default)] p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
                  <div className="h-5 w-2/3 rounded bg-[var(--color-bg-surface-subtle)]" />
                </div>
                <div className="h-6 w-20 rounded-full bg-[var(--color-bg-surface-subtle)] mb-4" />
                <div className="flex flex-col gap-2">
                  <div className="h-3 w-1/2 rounded bg-[var(--color-bg-surface-subtle)]" />
                  <div className="h-3 w-2/5 rounded bg-[var(--color-bg-surface-subtle)]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && projects.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'color-mix(in oklab, var(--color-chip-accent-fg) 10%, transparent)' }}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: 'var(--color-chip-accent-fg)' }}>
                <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M3 7l9 4 9-4M12 11v10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-[15px] text-[var(--color-text-secondary)]">Nenhum projeto encontrado.</p>
            <p className="max-w-[320px] text-[13px] text-[var(--color-text-tertiary)]">
              Quando o escritório vincular um projeto ao seu cadastro, ele aparecerá aqui.
            </p>
          </div>
        )}

        {/* Project cards */}
        {!isLoading && projects.length > 0 && (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, idx) => {
              const cfg = STATUS_CONFIG[project.status as ProjectStatus] ?? STATUS_CONFIG.draft;
              const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length]!;

              return (
                <Link key={project.id} href={`/cliente/${project.id}`}>
                  <div
                    className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
                    style={{ borderTopWidth: '3px', borderTopColor: accent }}
                  >
                    {/* Icon + title */}
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[18px]"
                        style={{ backgroundColor: cfg.bg }}
                      >
                        {cfg.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[16px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)] transition-colors">
                          {project.name}
                        </h3>
                        <div className="mt-1.5">
                          <span
                            className="inline-flex items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{ backgroundColor: cfg.bg, color: cfg.color }}
                          >
                            {cfg.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Dates */}
                    {(project.started_at || project.due_at) && (
                      <div className="mt-4 flex flex-col gap-1 border-t border-[var(--color-border-default)] pt-3">
                        {project.started_at && (
                          <div className="flex items-center gap-2 text-[12.5px] text-[var(--color-text-tertiary)]">
                            <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" fill="none">
                              <rect x="1.5" y="2" width="9" height="8" rx="1" stroke="currentColor" strokeWidth="1" />
                              <path d="M1.5 4.5h9" stroke="currentColor" strokeWidth="1" />
                              <path d="M4 1v2M8 1v2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                            </svg>
                            Início: {formatDate(project.started_at)}
                          </div>
                        )}
                        {project.due_at && (
                          <div className="flex items-center gap-2 text-[12.5px] text-[var(--color-text-tertiary)]">
                            <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" fill="none">
                              <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1" />
                              <path d="M6 3.5v3l2 1" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Previsão: {formatDate(project.due_at)}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Hover arrow */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-2">
                      <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                        <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
