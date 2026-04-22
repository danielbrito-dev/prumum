'use client';

import { useEffect, useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Button, DateInput, Select } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMinutes } from '@/lib/project-labels';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type TimeEntry = RouterOutputs['timeEntries']['list'][number];

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

/* ── helpers ────────────────────────────────────────────── */

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function toIsoRangeStart(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toISOString();
}
function toIsoRangeEnd(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.999`).toISOString();
}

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

function splitIso(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return { date: `${year}-${month}-${day}`, time: `${hour}:${minute}` };
}

function combineDateTime(date: string, time: string): string | null {
  if (!date || !time) return null;
  return new Date(`${date}T${time}:00`).toISOString();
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

export default function ApontamentosPage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const { data: me } = trpc.auth.me.useQuery();
  const myUserId = me?.user?.id ?? null;
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const canFilterOthers = myMembership?.role === 'owner' || myMembership?.role === 'admin';

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const membersQuery = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canFilterOthers },
  );

  const [filterProject, setFilterProject] = useState('');
  const [filterUser, setFilterUser] = useState(''); // vazio = eu
  const [filterFrom, setFilterFrom] = useState(daysAgoIso(7));
  const [filterTo, setFilterTo] = useState(todayIso());

  // filterUser: '' = eu, '__all__' = todos (para owner/admin), outro uuid = usuário específico
  const effectiveUserId = canFilterOthers
    ? filterUser === '__all__'
      ? undefined
      : filterUser || (myUserId ?? undefined)
    : myUserId ?? undefined;

  const entriesQuery = trpc.timeEntries.list.useQuery(
    {
      companyId: companyId!,
      projectId: filterProject || undefined,
      userId: effectiveUserId,
      from: filterFrom ? toIsoRangeStart(filterFrom) : undefined,
      to: filterTo ? toIsoRangeEnd(filterTo) : undefined,
    },
    { enabled: !!companyId && !!myUserId },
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

  /* ── derived ──────────────────────────────────────── */

  const projectOptions = useMemo(() => {
    return (projectsQuery.data ?? []).map((p) => ({ value: p.id, label: p.name }));
  }, [projectsQuery.data]);

  const memberOptions = useMemo(() => {
    const list = (membersQuery.data as unknown as Member[] | undefined) ?? [];
    return list
      .filter((m) => m.status === 'active' && m.user)
      .map((m) => ({ value: m.user!.id, label: m.user!.name }));
  }, [membersQuery.data]);

  const entries = entriesQuery.data ?? [];

  const totalMinutes = useMemo(
    () => entries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0),
    [entries],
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

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Breadcrumb */}
      <Reveal>
        <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
          <span className="text-[var(--color-text-secondary)]">Apontamentos</span>
        </nav>
      </Reveal>

      {/* Header */}
      <Reveal delay={40}>
        <div className="flex flex-col gap-2">
          <h1 className="font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-[30px]">
            Apontamentos de horas
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Registre o tempo investido em cada projeto e tarefa. Use o cronômetro no topo ou lance apontamentos manualmente.
          </p>
        </div>
      </Reveal>

      {/* Total destacado */}
      <Reveal delay={60}>
        <div
          className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-6"
        >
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
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                Total do período
              </span>
              <span className="font-[var(--font-display)] text-[24px] font-semibold tabular-nums text-[var(--color-text-primary)] sm:text-[28px]">
                {formatMinutes(totalMinutes)}
              </span>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Toolbar */}
      <Reveal delay={80}>
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Select
              value={filterProject}
              onChange={setFilterProject}
              options={[{ value: '', label: 'Todos os projetos' }, ...projectOptions]}
              placeholder="Projeto"
            />
            {canFilterOthers && (
              <Select
                value={filterUser}
                onChange={setFilterUser}
                options={[
                  { value: '', label: 'Eu' },
                  { value: '__all__', label: 'Todos' },
                  ...memberOptions,
                ]}
                placeholder="Pessoa"
              />
            )}
            <DateInput value={filterFrom} onChange={setFilterFrom} placeholder="De" />
            <DateInput value={filterTo} onChange={setFilterTo} placeholder="Até" />
            <Button onClick={() => setShowManual(true)}>
              <PlusIcon className="h-4 w-4 shrink-0" />
              Lançamento manual
            </Button>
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
            Nenhum apontamento no período selecionado.
          </p>
          <Button variant="ghost" onClick={() => setShowManual(true)}>
            <PlusIcon className="h-4 w-4 shrink-0" />
            Lançar manualmente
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
                {group.entries.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    isOwn={entry.user_id === myUserId}
                    onEdit={() => setEditing(entry)}
                  />
                ))}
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

/* ── Entry row ──────────────────────────────────────────── */

function EntryRow({
  entry,
  isOwn,
  onEdit,
}: {
  entry: TimeEntry;
  isOwn: boolean;
  onEdit: () => void;
}) {
  const start = formatTime(entry.started_at);
  const end = formatTime(entry.ended_at);

  return (
    <div className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
        style={{ backgroundColor: 'var(--color-chip-info-bg)', color: 'var(--color-chip-info-fg)' }}
        aria-hidden="true"
      >
        <ClockIcon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">
            {entry.project_name ?? 'Projeto'}
          </span>
          {entry.task_title && (
            <span className="truncate text-[12.5px] text-[var(--color-text-secondary)]">
              · {entry.task_title}
            </span>
          )}
        </div>
        {entry.description && (
          <p className="mt-0.5 line-clamp-1 text-[12.5px] text-[var(--color-text-secondary)]">
            {entry.description}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-[var(--color-text-tertiary)]">
          {start && end ? (
            <span className="tabular-nums">
              {start} – {end}
            </span>
          ) : start ? (
            <span className="tabular-nums">Iniciado às {start}</span>
          ) : null}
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
          onClick={onEdit}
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
}

/* ── Entry form modal (create/edit) ─────────────────────── */

type FormValues = {
  projectId: string;
  taskId: string;
  startedAt: string;
  endedAt: string;
  description: string;
};

type EntryFormProps =
  | {
      mode: 'create';
      companyId: string;
      entry?: undefined;
      projectOptions: { value: string; label: string }[];
      defaultProjectId?: string;
      onClose: () => void;
      onSubmit: (values: FormValues) => void;
      onDelete?: undefined;
      isSaving: boolean;
    }
  | {
      mode: 'edit';
      companyId: string;
      entry: TimeEntry;
      projectOptions: { value: string; label: string }[];
      defaultProjectId?: undefined;
      onClose: () => void;
      onSubmit: (values: FormValues) => void;
      onDelete: () => void;
      isSaving: boolean;
    };

export function EntryFormModal(props: EntryFormProps) {
  const isEdit = props.mode === 'edit';

  const initStart = isEdit ? splitIso(props.entry.started_at) : { date: todayIso(), time: '' };
  const initEnd = isEdit ? splitIso(props.entry.ended_at) : { date: todayIso(), time: '' };

  const [projectId, setProjectId] = useState(
    isEdit ? props.entry.project_id : props.defaultProjectId ?? '',
  );
  const [taskId, setTaskId] = useState(isEdit ? props.entry.task_id ?? '' : '');
  const [date, setDate] = useState(initStart.date);
  const [startTime, setStartTime] = useState(initStart.time);
  const [endDate, setEndDate] = useState(initEnd.date || initStart.date);
  const [endTime, setEndTime] = useState(initEnd.time);
  const [description, setDescription] = useState(isEdit ? props.entry.description ?? '' : '');
  const [error, setError] = useState<string | null>(null);

  const tasksQuery = trpc.tasks.list.useQuery(
    { companyId: props.companyId, projectId },
    { enabled: !!projectId },
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') props.onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [props]);

  const taskOptions = useMemo(() => {
    return (tasksQuery.data ?? []).map((t) => ({ value: t.id, label: t.title }));
  }, [tasksQuery.data]);

  function handleSubmit() {
    setError(null);
    if (!projectId) {
      setError('Selecione um projeto.');
      return;
    }
    const startIso = combineDateTime(date, startTime);
    if (!startIso) {
      setError('Informe data e hora de início.');
      return;
    }
    const endIso = combineDateTime(endDate || date, endTime);
    if (!endIso) {
      setError('Informe o horário de término.');
      return;
    }
    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setError('O término deve ser após o início.');
      return;
    }
    props.onSubmit({
      projectId,
      taskId,
      startedAt: startIso,
      endedAt: endIso,
      description: description.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={props.onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-[560px] max-h-[90vh] overflow-y-auto rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            {isEdit ? 'Editar apontamento' : 'Lançamento manual'}
          </h2>
          <button
            type="button"
            onClick={props.onClose}
            className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
            aria-label="Fechar"
          >
            <svg viewBox="0 0 14 14" className="h-4 w-4" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Projeto</label>
            <Select
              value={projectId}
              onChange={(v) => {
                setProjectId(v);
                setTaskId('');
              }}
              options={props.projectOptions}
              placeholder="Selecionar projeto"
            />
          </div>

          {projectId && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Tarefa (opcional)
              </label>
              <Select
                value={taskId}
                onChange={setTaskId}
                options={[{ value: '', label: 'Sem tarefa' }, ...taskOptions]}
                placeholder="Selecionar tarefa"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 sm:col-span-3">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Data</label>
              <DateInput value={date} onChange={(v) => { setDate(v); setEndDate(v); }} placeholder="dd/mm/aaaa" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="entry-start-time" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Início
              </label>
              <input
                id="entry-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="entry-end-time" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Fim
              </label>
              <input
                id="entry-end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Duração</label>
              <div className="flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-4 text-[14.5px] font-semibold tabular-nums text-[var(--color-text-primary)]">
                {(() => {
                  const s = combineDateTime(date, startTime);
                  const e = combineDateTime(endDate || date, endTime);
                  if (!s || !e) return '—';
                  const mins = Math.round((new Date(e).getTime() - new Date(s).getTime()) / 60000);
                  if (mins <= 0) return '—';
                  return formatMinutes(mins);
                })()}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="O que foi feito neste período..."
              className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
          </div>

          {error && <p className="text-[13px] text-[var(--color-error-600)]">{error}</p>}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          {isEdit ? (
            <button
              type="button"
              onClick={props.onDelete}
              className="text-[13px] font-medium text-[var(--color-error-600)] hover:underline"
            >
              Excluir
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={props.onClose}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={props.isSaving || !projectId}>
              {props.isSaving ? 'Salvando…' : isEdit ? 'Salvar' : 'Lançar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
