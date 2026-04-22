'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Button } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMinutes } from '@/lib/project-labels';
import { EntryFormModal } from '@/app/painel/apontamentos/page';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type TimeEntry = RouterOutputs['timeEntries']['list'][number];

/* ── helpers ────────────────────────────────────────────── */

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function formatDayLabel(isoDay: string): string {
  const d = new Date(`${isoDay}T12:00:00`);
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function startOfMonthIso(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
}

/* ── icons ──────────────────────────────────────────────── */

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ── page ───────────────────────────────────────────────── */

export default function ProjectHorasPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );
  const project = projectsQuery.data?.find((p) => p.id === id);

  const { data: me } = trpc.auth.me.useQuery();
  const myUserId = me?.user?.id ?? null;

  const entriesQuery = trpc.timeEntries.list.useQuery(
    { companyId: companyId!, projectId: id },
    { enabled: !!companyId },
  );

  const monthEntriesQuery = trpc.timeEntries.list.useQuery(
    { companyId: companyId!, projectId: id, from: startOfMonthIso() },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const [showManual, setShowManual] = useState(false);
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<TimeEntry | null>(null);

  const createManual = trpc.timeEntries.create.useMutation({
    onSuccess: () => {
      utils.timeEntries.list.invalidate();
      utils.timeEntries.summaryByProject.invalidate();
      setShowManual(false);
    },
  });

  const updateEntry = trpc.timeEntries.update.useMutation({
    onSuccess: () => {
      utils.timeEntries.list.invalidate();
      utils.timeEntries.summaryByProject.invalidate();
      setEditing(null);
    },
  });

  const deleteEntry = trpc.timeEntries.delete.useMutation({
    onSuccess: () => {
      utils.timeEntries.list.invalidate();
      utils.timeEntries.summaryByProject.invalidate();
      setEditing(null);
    },
  });

  const projectOptions = useMemo(() => {
    return (projectsQuery.data ?? []).map((p) => ({ value: p.id, label: p.name }));
  }, [projectsQuery.data]);

  /* ── derived ──────────────────────────────────────── */

  const entries = entriesQuery.data ?? [];
  const monthEntries = monthEntriesQuery.data ?? [];

  const totalMinutes = useMemo(
    () => entries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0),
    [entries],
  );
  const monthMinutes = useMemo(
    () => monthEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0),
    [monthEntries],
  );

  const groupedByDay = useMemo(() => {
    const buckets = new Map<string, TimeEntry[]>();
    for (const e of entries) {
      const key = dayKey(e.started_at);
      const arr = buckets.get(key) ?? [];
      arr.push(e);
      buckets.set(key, arr);
    }
    const days = Array.from(buckets.entries()).sort((a, b) => b[0].localeCompare(a[0]));
    return days.map(([day, list]) => ({
      day,
      label: formatDayLabel(day),
      entries: list,
      totalMinutes: list.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0),
    }));
  }, [entries]);

  const isLoading = companiesQuery.isLoading || (!!companyId && entriesQuery.isLoading);
  const projectShort = id.slice(0, 8);

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Breadcrumb + Voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">
              {project?.name?.slice(0, 20) ?? projectShort}
            </Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Horas</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      {/* Header */}
      <Reveal delay={40}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <h1 className="font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-[30px]">
              Horas do projeto
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Acompanhe o tempo investido neste projeto pelo time.
            </p>
          </div>
          <Button onClick={() => setShowManual(true)}>
            <PlusIcon className="h-4 w-4 shrink-0" />
            Lançar hora
          </Button>
        </div>
      </Reveal>

      {/* Destaques */}
      <Reveal delay={60}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-6">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 opacity-15"
              style={{ background: 'radial-gradient(circle, var(--color-chip-info-fg), transparent 70%)' }}
              aria-hidden="true"
            />
            <div className="relative flex items-center gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
                style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
              >
                <ClockIcon className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                  Total no projeto
                </span>
                <span className="font-[var(--font-display)] text-[24px] font-semibold tabular-nums text-[var(--color-text-primary)] sm:text-[28px]">
                  {formatMinutes(totalMinutes)}
                </span>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-6">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 opacity-15"
              style={{ background: 'radial-gradient(circle, var(--color-brand-accent), transparent 70%)' }}
              aria-hidden="true"
            />
            <div className="relative flex items-center gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
                style={{
                  backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
                  color: 'var(--color-brand-accent)',
                }}
              >
                <svg viewBox="0 0 16 16" className="h-6 w-6" fill="none">
                  <rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M2 6h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                  Este mês
                </span>
                <span className="font-[var(--font-display)] text-[24px] font-semibold tabular-nums text-[var(--color-text-primary)] sm:text-[28px]">
                  {formatMinutes(monthMinutes)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && entries.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-info-bg)' }}>
            <ClockIcon className="h-6 w-6" />
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhuma hora registrada neste projeto ainda.
          </p>
          <Button variant="ghost" onClick={() => setShowManual(true)}>
            <PlusIcon className="h-4 w-4 shrink-0" />
            Lançar primeira hora
          </Button>
        </div>
      )}

      {/* Lista por dia */}
      {!isLoading && entries.length > 0 && (
        <div className="flex flex-col gap-6">
          {groupedByDay.map((group) => (
            <div key={group.day} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="h-px w-8" style={{ backgroundColor: 'var(--color-chip-info-fg)' }} />
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-chip-info-fg)' }}>
                  {group.label}
                </p>
                <span
                  className="inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold tabular-nums"
                  style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                >
                  {formatMinutes(group.totalMinutes)}
                </span>
                <span className="h-px flex-1 bg-[var(--color-border-default)]" />
              </div>

              <div className="flex flex-col gap-2">
                {group.entries.map((entry) => {
                  const start = formatTime(entry.started_at);
                  const end = formatTime(entry.ended_at);
                  const isOwn = entry.user_id === myUserId;
                  return (
                    <div
                      key={entry.id}
                      className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]"
                    >
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                        style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                        aria-hidden="true"
                      >
                        <ClockIcon className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.task_title ? (
                            <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">
                              {entry.task_title}
                            </span>
                          ) : (
                            <span className="truncate text-[14px] font-medium text-[var(--color-text-secondary)]">
                              Sem tarefa vinculada
                            </span>
                          )}
                        </div>
                        {entry.description && (
                          <p className="mt-0.5 line-clamp-1 text-[12.5px] text-[var(--color-text-secondary)]">
                            {entry.description}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-[var(--color-text-tertiary)]">
                          {start && end && (
                            <span className="tabular-nums">
                              {start} – {end}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className="shrink-0 rounded-[var(--radius-sm)] px-2.5 py-1 text-[12.5px] font-semibold tabular-nums"
                        style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
                      >
                        {formatMinutes(entry.duration_minutes)}
                      </span>

                      {isOwn && (
                        <button
                          type="button"
                          onClick={() => setEditing(entry)}
                          title="Editar"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] opacity-0 transition-all group-hover:opacity-100 hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                        >
                          <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
                            <path d="M10.5 2.5l1 1M2 12l0.5-2.5L9.5 2.5l2 2L4.5 11.5 2 12z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal manual */}
      {showManual && companyId && (
        <EntryFormModal
          mode="create"
          companyId={companyId}
          projectOptions={projectOptions}
          defaultProjectId={id}
          onClose={() => setShowManual(false)}
          onSubmit={(values) =>
            createManual.mutate({
              companyId,
              projectId: values.projectId,
              taskId: values.taskId || null,
              startedAt: values.startedAt,
              endedAt: values.endedAt,
              description: values.description || null,
            })
          }
          isSaving={createManual.isPending}
        />
      )}

      {/* Modal editar */}
      {editing && companyId && (
        <EntryFormModal
          mode="edit"
          companyId={companyId}
          entry={editing}
          projectOptions={projectOptions}
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            updateEntry.mutate({
              id: editing.id,
              companyId,
              projectId: values.projectId,
              taskId: values.taskId || null,
              startedAt: values.startedAt,
              endedAt: values.endedAt,
              description: values.description || null,
            })
          }
          onDelete={() => setDeleteCandidate(editing)}
          isSaving={updateEntry.isPending}
        />
      )}

      <ConfirmDialog
        open={!!deleteCandidate}
        tone="destructive"
        title="Excluir apontamento?"
        description="O registro de horas será removido permanentemente."
        confirmLabel="Excluir"
        loading={deleteEntry.isPending}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!companyId || !deleteCandidate) return;
          deleteEntry.mutate(
            { id: deleteCandidate.id, companyId },
            {
              onSuccess: () => {
                setDeleteCandidate(null);
                if (editing?.id === deleteCandidate.id) setEditing(null);
              },
            },
          );
        }}
      />
    </div>
  );
}
