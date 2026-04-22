'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Badge, Button, Select } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_OPTIONS,
  TASK_PRIORITY_TONES,
  TASK_STATUS_COLORS,
  TASK_STATUS_LABELS,
  TASK_STATUS_TONES,
} from '@/lib/project-labels';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type Task = RouterOutputs['tasks']['listMine'][number];

type ViewMode = 'kanban' | 'list';

const STATUS_COLUMNS: ReadonlyArray<{ id: 'todo' | 'doing' | 'done' | 'blocked'; name: string }> = [
  { id: 'todo', name: 'A fazer' },
  { id: 'doing', name: 'Em andamento' },
  { id: 'done', name: 'Concluído' },
  { id: 'blocked', name: 'Travado' },
];

const PRIORITY_BORDER_COLORS: Record<string, string | null> = {
  urgent: 'var(--color-error-500)',
  high: 'var(--color-warning-500)',
  medium: null,
  low: 'var(--color-text-tertiary)',
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isOverdue(dueAt: string | null | undefined): boolean {
  if (!dueAt) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueAt < today;
}

function isDueSoon(dueAt: string | null | undefined): boolean {
  if (!dueAt) return false;
  const due = new Date(dueAt);
  const now = new Date();
  const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff <= 3;
}

export default function MinhasTarefasPage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const tasksQuery = trpc.tasks.listMine.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const [view, setView] = useState<ViewMode>('kanban');
  const [filterProject, setFilterProject] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');

  const [blockedPromptTask, setBlockedPromptTask] = useState<Task | null>(null);
  const [blockedReasonDraft, setBlockedReasonDraft] = useState('');

  const updateStatus = trpc.tasks.updateStatus.useMutation({
    onSuccess: () => {
      utils.tasks.listMine.invalidate();
      utils.tasks.list.invalidate();
      setBlockedPromptTask(null);
      setBlockedReasonDraft('');
    },
  });

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    (projectsQuery.data ?? []).forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projectsQuery.data]);

  const projectOptions = useMemo(() => {
    return (projectsQuery.data ?? []).map((p) => ({ value: p.id, label: p.name }));
  }, [projectsQuery.data]);

  const tasks = useMemo(() => {
    let list = tasksQuery.data ?? [];
    if (filterProject) list = list.filter((t) => t.project_id === filterProject);
    if (filterPriority) list = list.filter((t) => t.priority === filterPriority);
    return list;
  }, [tasksQuery.data, filterProject, filterPriority]);

  const openCount = tasks.filter((t) => t.status !== 'done').length;

  const isLoading = companiesQuery.isLoading || (!!companyId && tasksQuery.isLoading);

  function handleMoveStatus(task: Task, status: 'todo' | 'doing' | 'done' | 'blocked') {
    if (!companyId) return;
    if (status === 'blocked') {
      setBlockedPromptTask(task);
      setBlockedReasonDraft(task.blocked_reason ?? '');
      return;
    }
    updateStatus.mutate({ id: task.id, companyId, status });
  }

  function handleConfirmBlock() {
    if (!companyId || !blockedPromptTask) return;
    if (!blockedReasonDraft.trim()) return;
    updateStatus.mutate({
      id: blockedPromptTask.id,
      companyId,
      status: 'blocked',
      blockedReason: blockedReasonDraft.trim(),
    });
  }

  function handleToggleDone(task: Task) {
    if (!companyId) return;
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    updateStatus.mutate({ id: task.id, companyId, status: nextStatus });
  }

  // Lista view: agrupar por projeto
  const grouped = useMemo(() => {
    const buckets = new Map<string, Task[]>();
    for (const t of tasks) {
      const arr = buckets.get(t.project_id) ?? [];
      arr.push(t);
      buckets.set(t.project_id, arr);
    }
    const groups: { projectId: string; projectName: string; tasks: Task[] }[] = [];
    for (const [projectId, ts] of buckets) {
      groups.push({
        projectId,
        projectName: projectMap.get(projectId) ?? 'Projeto',
        tasks: ts,
      });
    }
    groups.sort((a, b) => a.projectName.localeCompare(b.projectName, 'pt-BR'));
    return groups;
  }, [tasks, projectMap]);

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Breadcrumb */}
      <Reveal>
        <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
          <span className="text-[var(--color-text-secondary)]">Minhas tarefas</span>
        </nav>
      </Reveal>

      {/* Header */}
      <Reveal delay={40}>
        <div className="flex flex-col gap-2">
          <h1 className="font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-[30px]">
            Minhas tarefas
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            {openCount === 0
              ? 'Nenhuma tarefa aberta. Respire fundo.'
              : openCount === 1
                ? '1 tarefa em aberto.'
                : `${openCount} tarefas em aberto.`}
          </p>
        </div>
      </Reveal>

      {/* Toolbar: view toggle + filtros */}
      <Reveal delay={60}>
        <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div
            className="inline-flex shrink-0 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-1"
            role="tablist"
          >
            {([
              { value: 'kanban', label: 'Kanban' },
              { value: 'list', label: 'Lista' },
            ] as const).map((opt) => {
              const active = view === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(opt.value)}
                  className="px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150"
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    color: active ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)',
                    backgroundColor: active ? 'var(--color-bg-surface-subtle)' : 'transparent',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-2 sm:grid-cols-2 sm:w-auto sm:min-w-[420px]">
            <Select
              value={filterProject}
              onChange={setFilterProject}
              options={[{ value: '', label: 'Todos os projetos' }, ...projectOptions]}
              placeholder="Projeto"
            />
            <Select
              value={filterPriority}
              onChange={setFilterPriority}
              options={[{ value: '', label: 'Todas as prioridades' }, ...TASK_PRIORITY_OPTIONS]}
              placeholder="Prioridade"
            />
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
      {!isLoading && tasks.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-success-bg)' }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: 'var(--color-chip-success-fg)' }}>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 12l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhuma tarefa atribuída a você.
          </p>
        </div>
      )}

      {/* Kanban view */}
      {!isLoading && tasks.length > 0 && view === 'kanban' && (
        <PersonalKanban
          tasks={tasks}
          projectMap={projectMap}
          onMoveStatus={handleMoveStatus}
        />
      )}

      {/* Lista view */}
      {!isLoading && tasks.length > 0 && view === 'list' && (
        <div className="flex flex-col gap-6">
          {grouped.map((group) => (
            <Reveal key={group.projectId} delay={20}>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                  <Link
                    href={`/painel/projetos/${group.projectId}`}
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] hover:underline"
                    style={{ color: 'var(--color-brand-accent)' }}
                  >
                    {group.projectName}
                  </Link>
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
                      color: 'var(--color-brand-accent)',
                    }}
                  >
                    {group.tasks.length}
                  </span>
                  <span className="h-px flex-1 bg-[var(--color-border-default)]" />
                </div>
                <div className="flex flex-col gap-2">
                  {group.tasks.map((task) => {
                    const statusTone = TASK_STATUS_TONES[task.status] ?? 'neutral';
                    const priorityTone = TASK_PRIORITY_TONES[task.priority] ?? 'neutral';
                    const overdue = isOverdue(task.due_at);
                    const dueSoon = !overdue && isDueSoon(task.due_at);
                    return (
                      <div
                        key={task.id}
                        className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleDone(task)}
                          title={task.status === 'done' ? 'Reabrir' : 'Marcar como concluída'}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                          style={{
                            borderColor: task.status === 'done' ? 'var(--color-success-600)' : 'var(--color-border-default)',
                            backgroundColor: task.status === 'done' ? 'var(--color-success-600)' : 'transparent',
                          }}
                        >
                          {task.status === 'done' && (
                            <svg viewBox="0 0 12 12" className="h-3 w-3 text-white" fill="none">
                              <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </button>

                        <Link
                          href={`/painel/projetos/${task.project_id}/tarefas`}
                          className="flex min-w-0 flex-1 items-center gap-3"
                        >
                          <span
                            className="min-w-0 flex-1 truncate text-[14px] font-medium"
                            style={{
                              color: task.status === 'done' ? 'var(--color-text-tertiary)' : 'var(--color-text-primary)',
                              textDecoration: task.status === 'done' ? 'line-through' : undefined,
                            }}
                          >
                            {task.title}
                          </span>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <Badge tone={statusTone}>{TASK_STATUS_LABELS[task.status] ?? task.status}</Badge>
                            {task.priority !== 'medium' && (
                              <Badge tone={priorityTone}>{TASK_PRIORITY_LABELS[task.priority] ?? task.priority}</Badge>
                            )}
                          </div>

                          {task.due_at && (
                            <span
                              className="shrink-0 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: overdue
                                  ? 'var(--color-error-100)'
                                  : dueSoon
                                    ? 'var(--color-warning-100)'
                                    : 'var(--color-bg-surface-subtle)',
                                color: overdue
                                  ? 'var(--color-error-600)'
                                  : dueSoon
                                    ? 'var(--color-warning-600)'
                                    : 'var(--color-text-tertiary)',
                              }}
                            >
                              {formatDate(task.due_at)}
                            </span>
                          )}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {/* Blocked reason modal */}
      {blockedPromptTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            onClick={() => setBlockedPromptTask(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
            style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
          >
            <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">Marcar como travada</h2>
            <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
              Descreva o motivo do bloqueio para o time saber o que destravar.
            </p>
            <textarea
              value={blockedReasonDraft}
              onChange={(e) => setBlockedReasonDraft(e.target.value)}
              placeholder="Ex: aguardando aprovação do cliente..."
              rows={3}
              autoFocus
              className="mt-4 flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setBlockedPromptTask(null)}>Cancelar</Button>
              <Button
                onClick={handleConfirmBlock}
                disabled={!blockedReasonDraft.trim() || updateStatus.isPending}
              >
                Confirmar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Personal Kanban ───────────────────────────────────── */

function PersonalKanban({
  tasks,
  projectMap,
  onMoveStatus,
}: {
  tasks: Task[];
  projectMap: Map<string, string>;
  onMoveStatus: (t: Task, status: 'todo' | 'doing' | 'done' | 'blocked') => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  const columns = useMemo(() => {
    return STATUS_COLUMNS.map((col) => {
      const colors = TASK_STATUS_COLORS[col.id] ?? { accentColor: '#5b6b7f', accentBg: 'var(--color-chip-neutral-bg)' };
      return {
        ...col,
        accentColor: colors.accentColor,
        accentBg: colors.accentBg,
        tasks: tasks.filter((t) => t.status === col.id),
      };
    });
  }, [tasks]);

  function onCardDragStart(e: React.DragEvent<HTMLDivElement>, taskId: string) {
    setDraggingId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
  }

  function onCardDragEnd() {
    setDraggingId(null);
    setDragOverColId(null);
  }

  function onColDragOver(e: React.DragEvent<HTMLDivElement>, colId: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColId !== colId) setDragOverColId(colId);
  }

  function onColDragLeave(colId: string) {
    if (dragOverColId === colId) setDragOverColId(null);
  }

  function onColDrop(e: React.DragEvent<HTMLDivElement>, colId: 'todo' | 'doing' | 'done' | 'blocked') {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverColId(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === colId) return;
    onMoveStatus(task, colId);
  }

  function moveBy(task: Task, direction: 'prev' | 'next') {
    const idx = STATUS_COLUMNS.findIndex((c) => c.id === task.status);
    const nextIdx = direction === 'prev' ? idx - 1 : idx + 1;
    const next = STATUS_COLUMNS[nextIdx];
    if (!next) return;
    onMoveStatus(task, next.id);
  }

  return (
    <div
      className="-mx-4 overflow-x-auto rounded-[var(--radius-xl)] border border-[var(--color-border-default)] p-4 sm:mx-0"
      style={{ backgroundColor: 'var(--color-bg-surface-subtle)' }}
    >
      <div className="flex gap-4 pb-1">
        {columns.map((col, colIndex) => {
          const isFirst = colIndex === 0;
          const isLast = colIndex === columns.length - 1;
          const isDragOver = dragOverColId === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => onColDragOver(e, col.id)}
              onDragLeave={() => onColDragLeave(col.id)}
              onDrop={(e) => onColDrop(e, col.id)}
              className={`flex w-[300px] shrink-0 flex-col overflow-hidden rounded-[var(--radius-lg)] transition-all ${
                isDragOver ? 'ring-2 ring-offset-2' : ''
              }`}
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.04), 0 1px 3px 0 rgb(0 0 0 / 0.06)',
                ...(isDragOver
                  ? ({
                      ['--tw-ring-color']: col.accentColor,
                      ['--tw-ring-offset-color']: 'var(--color-bg-surface-subtle)',
                    } as React.CSSProperties)
                  : {}),
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between gap-2 px-4 py-3"
                style={{
                  backgroundColor: col.accentBg,
                  borderBottom: `2px solid ${col.accentColor}`,
                }}
              >
                <span
                  className="truncate text-[12px] font-semibold uppercase tracking-[0.06em]"
                  style={{ color: col.accentColor }}
                >
                  {col.name}
                </span>
                <span
                  className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
                  style={{ backgroundColor: col.accentColor, color: '#fff' }}
                >
                  {col.tasks.length}
                </span>
              </div>

              {/* Body */}
              <div className="flex min-h-[200px] max-h-[640px] flex-col gap-2 overflow-y-auto p-3">
                {col.tasks.length === 0 && (
                  <div className="flex h-24 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] text-[12px] text-[var(--color-text-tertiary)]">
                    Arraste uma tarefa aqui
                  </div>
                )}
                {col.tasks.map((task) => {
                  const isDragging = draggingId === task.id;
                  const priority = task.priority ?? 'medium';
                  const priorityBorder = PRIORITY_BORDER_COLORS[priority];
                  const borderColor = priorityBorder ?? col.accentColor;
                  const priorityBorderWidth = priority === 'urgent' || priority === 'high' ? '4px' : '3px';
                  const overdue = isOverdue(task.due_at);
                  const dueSoon = !overdue && isDueSoon(task.due_at);
                  const projectName = projectMap.get(task.project_id) ?? 'Projeto';
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => onCardDragStart(e, task.id)}
                      onDragEnd={onCardDragEnd}
                      className={`group relative flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)] cursor-grab active:cursor-grabbing ${
                        isDragging ? 'opacity-30 rotate-1' : ''
                      }`}
                      style={{
                        boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                        borderLeft: `${priorityBorderWidth} solid ${borderColor}`,
                      }}
                    >
                      <span
                        className="min-w-0 truncate text-[13px] font-medium"
                        style={{
                          color: task.status === 'done' ? 'var(--color-text-tertiary)' : 'var(--color-text-primary)',
                          textDecoration: task.status === 'done' ? 'line-through' : undefined,
                        }}
                      >
                        {task.title}
                      </span>

                      <Link
                        href={`/painel/projetos/${task.project_id}/tarefas`}
                        onClick={(e) => e.stopPropagation()}
                        className="truncate text-[11px] font-medium uppercase tracking-[0.06em] hover:underline"
                        style={{ color: 'var(--color-brand-accent)' }}
                        title={`Abrir ${projectName}`}
                      >
                        {projectName}
                      </Link>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {priority !== 'medium' && (
                          <Badge tone={TASK_PRIORITY_TONES[priority] ?? 'neutral'}>
                            {TASK_PRIORITY_LABELS[priority] ?? priority}
                          </Badge>
                        )}
                        {task.due_at && (
                          <span
                            className="rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: overdue
                                ? 'var(--color-error-100)'
                                : dueSoon
                                  ? 'var(--color-warning-100)'
                                  : 'var(--color-bg-surface-subtle)',
                              color: overdue
                                ? 'var(--color-error-600)'
                                : dueSoon
                                  ? 'var(--color-warning-600)'
                                  : 'var(--color-text-tertiary)',
                            }}
                          >
                            {formatDate(task.due_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-0.5 pt-1">
                        {!isFirst && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBy(task, 'prev');
                            }}
                            title="Coluna anterior"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                          >
                            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                              <path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        )}
                        {!isLast && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBy(task, 'next');
                            }}
                            title="Próxima coluna"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                          >
                            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                              <path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {col.id === 'blocked' && task.blocked_reason && (
                        <p className="mt-1 rounded-[var(--radius-sm)] bg-[var(--color-error-100)] p-2 text-[11px] text-[var(--color-error-600)]">
                          {task.blocked_reason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
