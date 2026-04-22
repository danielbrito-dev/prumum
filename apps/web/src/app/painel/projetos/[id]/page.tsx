'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Badge, Button, Input } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  PROJECT_PRIORITY_LABELS,
  PROJECT_PRIORITY_TONES,
  PROJECT_TYPE_LABELS,
} from '@/lib/project-labels';

/* ── helpers ─────────────────────────────────────────────── */

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_CONFIG: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  active: { tone: 'success', label: 'Ativo' },
  paused: { tone: 'warning', label: 'Pausado' },
  completed: { tone: 'info', label: 'Concluído' },
  archived: { tone: 'neutral', label: 'Arquivado' },
};

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const portalSections = [
  {
    href: 'portal/entregas',
    title: 'Materiais',
    description: 'Arquivos e documentos técnicos do projeto',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-error-fg)',
    bg: 'var(--color-chip-error-bg)',
  },
  {
    href: 'portal/diario',
    title: 'Diário',
    description: 'Registros cronológicos e atualizações',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 14h4M8 17h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-accent-fg)',
    bg: 'var(--color-chip-accent-bg)',
  },
  {
    href: 'portal/imagens',
    title: 'Imagens e 3D',
    description: 'Fotos da obra e materiais visuais',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: 'var(--color-chip-info-fg)',
    bg: 'var(--color-chip-info-bg)',
  },
  {
    href: 'portal/compras',
    title: 'Lista de compras',
    description: 'Materiais, fornecedores e especificações',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M3 6h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-success-fg)',
    bg: 'var(--color-chip-success-bg)',
  },
  {
    href: 'portal/manual-cliente',
    title: 'Manual do cliente',
    description: 'Orientações e guias para o cliente',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-warning-fg)',
    bg: 'var(--color-chip-warning-bg)',
  },
  {
    href: 'portal/manual-obra',
    title: 'Manual de obra',
    description: 'Processo, etapas e orientações da obra',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M2 20h20M5 20V10l7-6 7 6v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 20v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
    color: '#2F3A4A',
    bg: 'var(--color-chip-neutral-bg)',
  },
];

/* ── page ────────────────────────────────────────────────── */

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const clientsQuery = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const companyStagesQuery = trpc.companyStages.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const roomsQuery = trpc.projectRooms.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const tasksQuery = trpc.tasks.list.useQuery(
    { companyId: companyId!, projectId: id },
    { enabled: !!companyId },
  );
  const tasksCount = tasksQuery.data?.length ?? 0;

  const meetingsQuery = trpc.meetings.list.useQuery(
    { companyId: companyId!, projectId: id, status: 'scheduled' },
    { enabled: !!companyId },
  );
  const upcomingMeetingsCount = useMemo(() => {
    const list = meetingsQuery.data ?? [];
    const now = new Date().toISOString();
    return list.filter((m) => m.scheduled_at >= now).length;
  }, [meetingsQuery.data]);

  const stagesQuery = trpc.projectStages.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const nextSteps = useMemo(() => {
    const now = new Date();
    const todayISO = now.toISOString().slice(0, 10);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // Próxima reunião agendada (mais cedo no futuro)
    const nextMeeting = (meetingsQuery.data ?? [])
      .filter((m) => m.scheduled_at >= now.toISOString())
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))[0] ?? null;

    // Próxima fase aguardando aprovação (pending ou revision_requested)
    const pendingStage = (stagesQuery.data ?? [])
      .filter((s) => s.approval_status === 'pending' || s.approval_status === 'revision_requested')
      .sort((a, b) => a.order_index - b.order_index)[0] ?? null;

    // Tarefas com prazo nos próximos 7 dias (não concluídas)
    const dueTasks = (tasksQuery.data ?? [])
      .filter((t) => t.status !== 'done' && t.due_at && t.due_at >= todayISO && t.due_at <= in7Days)
      .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))
      .slice(0, 3);

    return { nextMeeting, pendingStage, dueTasks };
  }, [meetingsQuery.data, stagesQuery.data, tasksQuery.data]);

  const hasNextSteps =
    nextSteps.nextMeeting || nextSteps.pendingStage || nextSteps.dueTasks.length > 0;

  const isLoading = companiesQuery.isLoading || (!!companyId && projectsQuery.isLoading);
  const project = projectsQuery.data?.find((p) => p.id === id);
  const client = project ? clientsQuery.data?.find((c) => c.id === project.client_id) : null;

  const currentStage = project?.current_stage_id
    ? companyStagesQuery.data?.find((s) => s.id === project.current_stage_id)
    : null;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div className="h-3.5 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border-default)] p-6">
              <div className="h-12 w-12 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="mt-4 h-5 w-2/3 rounded bg-[var(--color-bg-surface-subtle)]" />
              <div className="mt-2 h-3 w-full rounded bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-error-bg)' }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: 'var(--color-chip-error-fg)' }}>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 7v6M12 16v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">Projeto não encontrado.</p>
          <Link href="/painel/projetos" className="text-[13px] font-medium text-[var(--color-brand-primary)] hover:underline">
            Voltar para projetos
          </Link>
        </div>
      </div>
    );
  }

  const badge = STATUS_CONFIG[project.status as ProjectStatus] ?? STATUS_CONFIG.draft;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb + Voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <span className="max-w-[120px] truncate text-[var(--color-text-secondary)] sm:max-w-none">{project.name}</span>
          </nav>
          <Link
            href="/painel/projetos"
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      {/* Project header card */}
      <Reveal delay={40}>
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 sm:p-6 md:p-8">
          {/* Decorative glow */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 opacity-15"
            style={{ background: 'radial-gradient(circle, var(--color-brand-accent), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="min-w-0 truncate font-[var(--font-display)] text-[24px] font-semibold leading-tight tracking-tight text-[var(--color-text-primary)] sm:text-[28px]">
                  {project.name}
                </h1>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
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
                </div>
              </div>

              {/* Info rows */}
              <div className="mt-4 flex flex-col gap-2">
                {(project.address_street || project.address_city) && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'var(--color-chip-info-bg)' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-chip-info-fg)' }}>
                        <path d="M8 1.5a4.5 4.5 0 0 1 4.5 4.5c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                        <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                    </div>
                    <span className="text-[12px] text-[var(--color-text-secondary)] sm:text-[13px]">
                      {[project.address_street, project.address_number, project.address_neighborhood, project.address_city].filter(Boolean).join(', ')}
                      {project.address_state ? ` — ${project.address_state}` : ''}
                    </span>
                  </div>
                )}

                {client && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'var(--color-chip-success-bg)' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-chip-success-fg)' }}>
                        <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <span className="text-[13px] text-[var(--color-text-secondary)]">
                      {client.name}
                      {client.phone && <> · {client.phone}</>}
                    </span>
                  </div>
                )}

                {(project.started_at || project.due_at || project.construction_starts_at) && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'var(--color-chip-warning-bg)' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-chip-warning-fg)' }}>
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M8 4.5v4l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-[13px] text-[var(--color-text-secondary)]">
                      {project.started_at && <>Início: {formatDate(project.started_at)}</>}
                      {project.started_at && project.due_at && ' · '}
                      {project.due_at && <>Previsão: {formatDate(project.due_at)}</>}
                      {(project.started_at || project.due_at) && project.construction_starts_at && ' · '}
                      {project.construction_starts_at && <>Obra: {formatDate(project.construction_starts_at)}</>}
                    </span>
                  </div>
                )}
              </div>

              {/* Cômodos do projeto */}
              {roomsQuery.data && roomsQuery.data.length > 0 && (
                <div className="mt-4 flex flex-col gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                    Cômodos
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {roomsQuery.data.map((room) => (
                      <span
                        key={room.id}
                        className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]"
                      >
                        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" style={{ color: 'var(--color-chip-info-fg)' }}>
                          <path d="M2 13h12M4 13V7l4-3 4 3v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M7 13v-3h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                        </svg>
                        {room.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Fase atual do projeto */}
              {currentStage && (
                <div className="mt-4 flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)' }}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-brand-accent)' }}>
                      <path d="M3 3h7l3 3v7H3z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      <path d="M10 3v3h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 9l2 2 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">Fase atual</span>
                  <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{currentStage.name}</span>
                </div>
              )}
            </div>

            <Link
              href={`/painel/projetos/${id}/editar`}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Editar
            </Link>
          </div>
        </div>
      </Reveal>

      {/* Próximos passos */}
      {hasNextSteps && (
        <Reveal delay={60}>
          <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--color-chip-warning-bg)', color: 'var(--color-chip-warning-fg)' }}
              >
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                  <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Próximos passos</h3>
            </div>
            <div className="flex flex-col gap-2.5">
              {nextSteps.nextMeeting && (
                <Link
                  href={`/painel/projetos/${id}/reunioes`}
                  className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3.5 py-2.5 transition-colors hover:border-[var(--color-border-strong)]"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                    style={{
                      backgroundColor: nextSteps.nextMeeting.kind === 'visit' ? 'var(--color-chip-accent-bg)' : 'var(--color-chip-info-bg)',
                      color: nextSteps.nextMeeting.kind === 'visit' ? 'var(--color-chip-accent-fg)' : 'var(--color-chip-info-fg)',
                    }}
                  >
                    {nextSteps.nextMeeting.kind === 'visit' ? (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <path d="M2 13h12M3 13V7l5-4 5 4v6" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
                        <path d="M6 13v-3h4v3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <rect x="2" y="3" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                        <path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                      {nextSteps.nextMeeting.kind === 'visit' ? 'Visita' : 'Reunião'}: {nextSteps.nextMeeting.title}
                    </p>
                    <p className="text-[11.5px] text-[var(--color-text-secondary)]">
                      {new Date(nextSteps.nextMeeting.scheduled_at).toLocaleDateString('pt-BR', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                      {' · '}
                      {new Date(nextSteps.nextMeeting.scheduled_at).toLocaleTimeString('pt-BR', {
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>
                </Link>
              )}

              {nextSteps.pendingStage && (
                <Link
                  href={`/painel/projetos/${id}/editar`}
                  className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3.5 py-2.5 transition-colors hover:border-[var(--color-border-strong)]"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                    style={{ backgroundColor: 'var(--color-chip-warning-bg)', color: 'var(--color-chip-warning-fg)' }}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                      <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                      Aprovação pendente: fase {nextSteps.pendingStage.name}
                    </p>
                    <p className="text-[11.5px] text-[var(--color-text-secondary)]">
                      {nextSteps.pendingStage.approval_status === 'revision_requested'
                        ? 'Cliente pediu revisão'
                        : 'Aguardando aprovação do cliente'}
                    </p>
                  </div>
                </Link>
              )}

              {nextSteps.dueTasks.map((task) => {
                const dueISO = task.due_at ?? '';
                const isOverdue = dueISO < new Date().toISOString().slice(0, 10);
                return (
                  <Link
                    key={task.id}
                    href={`/painel/projetos/${id}/tarefas`}
                    className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3.5 py-2.5 transition-colors hover:border-[var(--color-border-strong)]"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                      style={{
                        backgroundColor: isOverdue ? 'var(--color-error-100)' : 'var(--color-chip-accent-bg)',
                        color: isOverdue ? 'var(--color-error-600)' : 'var(--color-chip-accent-fg)',
                      }}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                        <path d="M5 8l2 2 4-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                        {task.title}
                      </p>
                      <p
                        className="text-[11.5px]"
                        style={{ color: isOverdue ? 'var(--color-error-600)' : 'var(--color-text-secondary)' }}
                      >
                        Prazo: {formatDate(task.due_at)}
                        {isOverdue ? ' · atrasada' : ''}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </Reveal>
      )}

      {/* Portal sections */}
      <Reveal delay={80}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
              Portal do projeto
            </p>
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {/* Tarefas card (interno do time) */}
            <Reveal delay={90}>
              <Link href={`/painel/projetos/${id}/tarefas`}>
                <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: 'var(--color-chip-accent-bg)', color: 'var(--color-chip-accent-fg)' }}
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M8 12l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                      Tarefas
                    </h3>
                    {tasksCount > 0 && (
                      <span
                        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--color-chip-accent-bg)', color: 'var(--color-chip-accent-fg)' }}
                      >
                        {tasksCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                    Acompanhe as tarefas internas do time
                  </p>
                  <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </Link>
            </Reveal>

            {portalSections.map((section, index) => (
              <Reveal key={section.href} delay={100 + index * 30}>
                <Link href={`/painel/projetos/${id}/${section.href}`}>
                  <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                      style={{ backgroundColor: section.bg, color: section.color }}
                    >
                      {section.icon}
                    </div>

                    <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                      {section.description}
                    </p>

                    <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                      <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                        <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}

            {/* Reuniões card */}
            <Reveal delay={95 + portalSections.length * 30}>
              <Link href={`/painel/projetos/${id}/reunioes`}>
                <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M3 10h18M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                      Reuniões
                    </h3>
                    {upcomingMeetingsCount > 0 && (
                      <span
                        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                      >
                        {upcomingMeetingsCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                    Agende reuniões e visitas à obra
                  </p>
                  <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </Link>
            </Reveal>

            {/* Horas card */}
            <Reveal delay={97 + portalSections.length * 30}>
              <Link href={`/painel/projetos/${id}/horas`}>
                <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                    Horas
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                    Apontamentos de tempo do time no projeto
                  </p>
                  <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </Link>
            </Reveal>

            {/* Contratos card */}
            <Reveal delay={100 + portalSections.length * 30}>
              <Link href={`/painel/projetos/${id}/contratos`}>
                <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: 'var(--color-chip-neutral-bg)', color: '#5b6b7f' }}
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M9 15l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                    Contratos
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                    Gerar e gerenciar contratos do projeto
                  </p>
                  <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </Reveal>

    </div>
  );
}

/* ── Fases ──────────────────────────────────────────────── */

const APPROVAL_CONFIG: Record<string, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  pending: { tone: 'neutral', label: 'Pendente' },
  approved: { tone: 'success', label: 'Aprovada' },
  revision_requested: { tone: 'warning', label: 'Revisão solicitada' },
};

const STAGE_STATUS_CONFIG: Record<string, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  pending: { tone: 'neutral', label: 'Pendente' },
  in_progress: { tone: 'info', label: 'Em andamento' },
  done: { tone: 'success', label: 'Concluída' },
};

function StagesSection({ projectId, companyId }: { projectId: string; companyId: string }) {
  const [newStage, setNewStage] = useState('');

  const utils = trpc.useUtils();

  const { data: stages, isLoading } = trpc.projectStages.list.useQuery(
    { projectId, companyId },
  );

  const createStage = trpc.projectStages.create.useMutation({
    onSuccess: () => {
      utils.projectStages.list.invalidate();
      setNewStage('');
    },
  });

  const approveStage = trpc.projectStages.approve.useMutation({
    onSuccess: () => utils.projectStages.list.invalidate(),
  });

  const requestRevision = trpc.projectStages.requestRevision.useMutation({
    onSuccess: () => utils.projectStages.list.invalidate(),
  });

  const deleteStage = trpc.projectStages.delete.useMutation({
    onSuccess: () => utils.projectStages.list.invalidate(),
  });

  function handleAdd() {
    if (!newStage.trim()) return;
    createStage.mutate({ projectId, companyId, name: newStage.trim() });
  }

  return (
    <Reveal delay={140}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
            Fases do projeto
          </p>
          <span className="h-px flex-1 bg-[var(--color-border-default)]" />
        </div>

        {/* Adicionar fase */}
        <div className="flex gap-2">
          <div className="flex-1" style={{ maxWidth: '320px' }}>
            <Input
              placeholder="Nome da fase (ex: Estudo preliminar…)"
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
            />
          </div>
          <Button
            onClick={handleAdd}
            disabled={createStage.isPending || !newStage.trim()}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Adicionar
          </Button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && stages && stages.length === 0 && (
          <p className="text-[13px] text-[var(--color-text-tertiary)]">
            Nenhuma fase cadastrada. Adicione fases para organizar o andamento do projeto.
          </p>
        )}

        {/* Lista de fases */}
        {!isLoading && stages && stages.length > 0 && (
          <div className="flex flex-col gap-2">
            {stages.map((stage) => {
              const stageStatusBadge = STAGE_STATUS_CONFIG[stage.status] ?? { tone: 'neutral' as const, label: 'Pendente' };
              const approvalBadge = APPROVAL_CONFIG[stage.approval_status ?? 'pending'] ?? { tone: 'neutral' as const, label: 'Pendente' };
              return (
                <div
                  key={stage.id}
                  className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]"
                >
                  {/* Order number */}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-surface-subtle)] text-[12px] font-semibold text-[var(--color-text-tertiary)]">
                    {stage.order_index}
                  </span>

                  {/* Stage info */}
                  <div className="min-w-0 flex-1">
                    <span className="text-[14px] font-medium text-[var(--color-text-primary)]">
                      {stage.name}
                    </span>
                    {stage.due_at && (
                      <span className="ml-2 text-[12px] text-[var(--color-text-tertiary)]">
                        Prazo: {formatDate(stage.due_at)}
                      </span>
                    )}
                  </div>

                  {/* Badges */}
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={stageStatusBadge.tone}>{stageStatusBadge.label}</Badge>
                    <Badge tone={approvalBadge.tone}>{approvalBadge.label}</Badge>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    {stage.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => approveStage.mutate({ stageId: stage.id, companyId })}
                        disabled={approveStage.isPending}
                        title="Aprovar fase"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-success-600)] transition-colors hover:bg-[var(--color-success-100)]"
                      >
                        <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none">
                          <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    )}
                    {stage.approval_status !== 'revision_requested' && stage.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => requestRevision.mutate({ stageId: stage.id, companyId })}
                        disabled={requestRevision.isPending}
                        title="Solicitar revisão"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-warning-600)] transition-colors hover:bg-[var(--color-warning-100)]"
                      >
                        <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none">
                          <path d="M6 2v5M6 9v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteStage.mutate({ id: stage.id, companyId })}
                      disabled={deleteStage.isPending}
                      title="Excluir fase"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-error-600)] hover:bg-[var(--color-error-100)]"
                    >
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                        <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Reveal>
  );
}

