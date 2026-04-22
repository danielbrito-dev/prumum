'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Badge, Button, DateInput, Input, Select } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_OPTIONS,
  TASK_PRIORITY_TONES,
  TASK_STATUS_COLORS,
  TASK_STATUS_LABELS,
  TASK_STATUS_OPTIONS,
  TASK_STATUS_TONES,
} from '@/lib/project-labels';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type Task = RouterOutputs['tasks']['list'][number];

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

type ViewMode = 'list' | 'kanban';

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

/* ── page ─────────────────────────────────────────────────── */

export default function ProjectTasksPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );
  const project = projectsQuery.data?.find((p) => p.id === id);

  const stagesQuery = trpc.projectStages.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const membersQuery = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  /* ── state ─────────────────────────────────────────── */

  const [view, setView] = useState<ViewMode>('kanban');
  const [filterStage, setFilterStage] = useState<string>('');
  const [filterAssignee, setFilterAssignee] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');

  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newStageId, setNewStageId] = useState('');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [newDueAt, setNewDueAt] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [blockedPromptTask, setBlockedPromptTask] = useState<Task | null>(null);
  const [blockedReasonDraft, setBlockedReasonDraft] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState<Task | null>(null);

  const tasksQuery = trpc.tasks.list.useQuery(
    {
      companyId: companyId!,
      projectId: id,
      stageId: filterStage || undefined,
      assigneeUserId: filterAssignee || undefined,
      status: (filterStatus as 'todo' | 'doing' | 'done' | 'blocked') || undefined,
    },
    { enabled: !!companyId },
  );

  const tasks = useMemo(() => {
    const list = tasksQuery.data ?? [];
    if (!filterPriority) return list;
    return list.filter((t) => t.priority === filterPriority);
  }, [tasksQuery.data, filterPriority]);

  const memberOptions = useMemo(() => {
    const list = (membersQuery.data as unknown as Member[] | undefined) ?? [];
    return list
      .filter((m) => m.status === 'active' && m.user)
      .map((m) => ({ value: m.user!.id, label: m.user!.name }));
  }, [membersQuery.data]);

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    memberOptions.forEach((m) => map.set(m.value, m.label));
    return map;
  }, [memberOptions]);

  const stageOptions = useMemo(() => {
    const list = stagesQuery.data ?? [];
    return list.map((s) => ({ value: s.id, label: s.name }));
  }, [stagesQuery.data]);

  const stageMap = useMemo(() => {
    const map = new Map<string, string>();
    (stagesQuery.data ?? []).forEach((s) => map.set(s.id, s.name));
    return map;
  }, [stagesQuery.data]);

  /* ── mutations ─────────────────────────────────────── */

  const createTask = trpc.tasks.create.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      setShowNew(false);
      setNewTitle('');
      setNewDescription('');
      setNewStageId('');
      setNewAssigneeId('');
      setNewPriority('medium');
      setNewDueAt('');
      setCreateError(null);
    },
    onError: (err) => setCreateError(err.message),
  });

  const updateTask = trpc.tasks.update.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
    },
  });

  const updateStatus = trpc.tasks.updateStatus.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      setBlockedPromptTask(null);
      setBlockedReasonDraft('');
    },
  });

  const deleteTask = trpc.tasks.delete.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      setEditingTask(null);
    },
  });

  function handleCreate() {
    if (!companyId) return;
    if (!newTitle.trim()) return;
    createTask.mutate({
      companyId,
      projectId: id,
      title: newTitle.trim(),
      description: newDescription.trim() || undefined,
      stageId: newStageId || null,
      assigneeUserId: newAssigneeId || null,
      priority: newPriority,
      dueAt: newDueAt || null,
    });
  }

  function handleToggleDone(task: Task) {
    if (!companyId) return;
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    updateStatus.mutate({ id: task.id, companyId, status: nextStatus });
  }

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

  /* ── grouped list for "Lista" view ─────────────────── */

  const groupedByStage = useMemo(() => {
    if (filterStage) {
      return [{ stageId: filterStage, stageName: stageMap.get(filterStage) ?? 'Fase', tasks }];
    }
    const buckets = new Map<string | null, Task[]>();
    for (const t of tasks) {
      const key = t.stage_id;
      const arr = buckets.get(key) ?? [];
      arr.push(t);
      buckets.set(key, arr);
    }
    // Mantém a ordem das fases, com "sem fase" no final
    const groups: { stageId: string | null; stageName: string; tasks: Task[] }[] = [];
    for (const s of stagesQuery.data ?? []) {
      const arr = buckets.get(s.id);
      if (arr && arr.length) {
        groups.push({ stageId: s.id, stageName: s.name, tasks: arr });
      }
    }
    const noStage = buckets.get(null);
    if (noStage && noStage.length) {
      groups.push({ stageId: null, stageName: 'Sem fase', tasks: noStage });
    }
    return groups;
  }, [tasks, stagesQuery.data, stageMap, filterStage]);

  /* ── render ────────────────────────────────────────── */

  const isLoading = companiesQuery.isLoading || (!!companyId && (projectsQuery.isLoading || tasksQuery.isLoading));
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
            <span className="text-[var(--color-text-secondary)]">Tarefas</span>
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
        <div className="flex flex-col gap-2">
          <h1 className="font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-[30px]">
            Tarefas do projeto
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Organize, priorize e acompanhe as tarefas internas do time neste projeto.
          </p>
        </div>
      </Reveal>

      {/* Toolbar: view toggle + filters + new */}
      <Reveal delay={60}>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
            {/* View toggle */}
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

            {/* Novo botão */}
            <Button onClick={() => setShowNew((v) => !v)}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Nova tarefa
            </Button>
          </div>

          {/* Filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={filterStage}
              onChange={setFilterStage}
              options={[{ value: '', label: 'Todas as fases' }, ...stageOptions]}
              placeholder="Fase"
            />
            <Select
              value={filterAssignee}
              onChange={setFilterAssignee}
              options={[{ value: '', label: 'Todos os responsáveis' }, ...memberOptions]}
              placeholder="Responsável"
            />
            <Select
              value={filterStatus}
              onChange={setFilterStatus}
              options={[{ value: '', label: 'Todos os status' }, ...TASK_STATUS_OPTIONS]}
              placeholder="Status"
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

      {/* New form */}
      {showNew && (
        <Reveal>
          <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">Nova tarefa</h2>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
                aria-label="Fechar"
              >
                <svg viewBox="0 0 14 14" className="h-4 w-4" fill="none">
                  <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  placeholder="Título da tarefa"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Descrição (opcional)"
                  rows={3}
                  className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none transition-colors"
                />
              </div>
              <Select
                value={newStageId}
                onChange={setNewStageId}
                options={[{ value: '', label: 'Sem fase' }, ...stageOptions]}
                placeholder="Fase"
              />
              <Select
                value={newAssigneeId}
                onChange={setNewAssigneeId}
                options={[{ value: '', label: 'Sem responsável' }, ...memberOptions]}
                placeholder="Responsável"
              />
              <Select
                value={newPriority}
                onChange={(v) => setNewPriority(v as typeof newPriority)}
                options={TASK_PRIORITY_OPTIONS as unknown as { value: string; label: string }[]}
                placeholder="Prioridade"
              />
              <DateInput value={newDueAt} onChange={setNewDueAt} placeholder="dd/mm/aaaa" />
            </div>

            {createError && (
              <p className="text-[13px] text-[var(--color-error-600)]">{createError}</p>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowNew(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={createTask.isPending || !newTitle.trim()}>
                {createTask.isPending ? 'Criando…' : 'Criar tarefa'}
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && tasks.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-accent-bg)' }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: 'var(--color-chip-accent-fg)' }}>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 12l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">Nenhuma tarefa por aqui ainda.</p>
          <Button onClick={() => setShowNew(true)}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Criar primeira tarefa
          </Button>
        </div>
      )}

      {/* Lista view */}
      {!isLoading && tasks.length > 0 && view === 'list' && (
        <div className="flex flex-col gap-6">
          {groupedByStage.map((group) => (
            <div key={String(group.stageId)} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                  {group.stageName}
                </p>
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
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    assigneeName={task.assignee_user_id ? memberMap.get(task.assignee_user_id) ?? null : null}
                    onToggleDone={() => handleToggleDone(task)}
                    onOpen={() => setEditingTask(task)}
                    onDelete={() => setDeleteCandidate(task)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Kanban view */}
      {!isLoading && tasks.length > 0 && view === 'kanban' && companyId && (
        <TasksKanban
          tasks={tasks}
          memberMap={memberMap}
          onOpen={(t) => setEditingTask(t)}
          onMoveStatus={handleMoveStatus}
        />
      )}

      {/* Edit modal */}
      {editingTask && companyId && (
        <TaskEditModal
          task={editingTask}
          companyId={companyId}
          stageOptions={stageOptions}
          memberOptions={memberOptions}
          onClose={() => setEditingTask(null)}
          onSave={(values) => {
            updateTask.mutate(
              { id: editingTask.id, companyId, ...values },
              { onSuccess: () => setEditingTask(null) },
            );
          }}
          onDelete={() => setDeleteCandidate(editingTask)}
          isSaving={updateTask.isPending}
        />
      )}

      <ConfirmDialog
        open={!!deleteCandidate}
        tone="destructive"
        title="Excluir tarefa?"
        description={deleteCandidate ? `"${deleteCandidate.title}" será removida permanentemente.` : undefined}
        confirmLabel="Excluir"
        loading={deleteTask.isPending}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!companyId || !deleteCandidate) return;
          deleteTask.mutate(
            { id: deleteCandidate.id, companyId },
            {
              onSuccess: () => {
                setDeleteCandidate(null);
                if (editingTask?.id === deleteCandidate.id) setEditingTask(null);
              },
            },
          );
        }}
      />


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

/* ── Task row (Lista) ─────────────────────────────────── */

function TaskRow({
  task,
  assigneeName,
  onToggleDone,
  onOpen,
  onDelete,
}: {
  task: Task;
  assigneeName: string | null;
  onToggleDone: () => void;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const statusTone = TASK_STATUS_TONES[task.status] ?? 'neutral';
  const priorityTone = TASK_PRIORITY_TONES[task.priority] ?? 'neutral';
  const overdue = isOverdue(task.due_at);
  const dueSoon = !overdue && isDueSoon(task.due_at);

  return (
    <div className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]">
      {/* Checkbox de conclusão rápida */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleDone();
        }}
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

      {/* Conteúdo clicável */}
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span
          className="min-w-0 flex-1 truncate text-[14px] font-medium"
          style={{
            color: task.status === 'done' ? 'var(--color-text-tertiary)' : 'var(--color-text-primary)',
            textDecoration: task.status === 'done' ? 'line-through' : undefined,
          }}
        >
          {task.title}
        </span>

        {/* Badges */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge tone={statusTone}>{TASK_STATUS_LABELS[task.status] ?? task.status}</Badge>
          {task.priority !== 'medium' && (
            <Badge tone={priorityTone}>{TASK_PRIORITY_LABELS[task.priority] ?? task.priority}</Badge>
          )}
        </div>

        {/* Responsável */}
        {assigneeName && (
          <div className="hidden items-center gap-1.5 sm:flex shrink-0">
            <div
              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold uppercase"
              style={{ backgroundColor: 'var(--color-bg-surface-subtle)', color: 'var(--color-text-secondary)' }}
              aria-hidden="true"
            >
              {assigneeName.slice(0, 1)}
            </div>
            <span className="max-w-[140px] truncate text-[12px] text-[var(--color-text-secondary)]">{assigneeName}</span>
          </div>
        )}

        {/* Prazo */}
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
      </button>

      {/* Delete */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        title="Excluir tarefa"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] opacity-0 transition-all group-hover:opacity-100 hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-600)]"
      >
        <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
          <path d="M3 4h8M5 4V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1M4 4l1 8h4l1-8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

/* ── Kanban ───────────────────────────────────────────── */

function TasksKanban({
  tasks,
  memberMap,
  onOpen,
  onMoveStatus,
}: {
  tasks: Task[];
  memberMap: Map<string, string>;
  onOpen: (t: Task) => void;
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
                  const assigneeName = task.assignee_user_id ? memberMap.get(task.assignee_user_id) ?? null : null;
                  const overdue = isOverdue(task.due_at);
                  const dueSoon = !overdue && isDueSoon(task.due_at);
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => onCardDragStart(e, task.id)}
                      onDragEnd={onCardDragEnd}
                      onClick={() => onOpen(task)}
                      className={`group relative flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)] cursor-grab active:cursor-grabbing ${
                        isDragging ? 'opacity-30 rotate-1' : ''
                      }`}
                      style={{
                        boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                        borderLeft: `${priorityBorderWidth} solid ${borderColor}`,
                      }}
                    >
                      <span className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                        {task.title}
                      </span>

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

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="truncate text-[11px] text-[var(--color-text-secondary)]">
                          {assigneeName ?? 'Sem responsável'}
                        </span>
                        <div className="flex items-center gap-0.5">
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

/* ── Edit modal ───────────────────────────────────────── */

function TaskEditModal({
  task,
  companyId,
  stageOptions,
  memberOptions,
  onClose,
  onSave,
  onDelete,
  isSaving,
}: {
  task: Task;
  companyId: string;
  stageOptions: { value: string; label: string }[];
  memberOptions: { value: string; label: string }[];
  onClose: () => void;
  onSave: (values: {
    title?: string;
    description?: string | null;
    stageId?: string | null;
    assigneeUserId?: string | null;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    status?: 'todo' | 'doing' | 'done' | 'blocked';
    blockedReason?: string | null;
    dueAt?: string | null;
  }) => void;
  onDelete: () => void;
  isSaving: boolean;
}) {
  const utils = trpc.useUtils();
  const [formError, setFormError] = useState<string | null>(null);
  const startTimer = trpc.timeEntries.start.useMutation({
    onSuccess: () => {
      utils.timeEntries.current.invalidate();
      utils.timeEntries.list.invalidate();
      onClose();
    },
    onError: (err) => setFormError(err.message),
  });

  function handleStartTimer() {
    setFormError(null);
    startTimer.mutate({
      companyId,
      projectId: task.project_id,
      taskId: task.id,
      description: task.title,
    });
  }
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [stageId, setStageId] = useState(task.stage_id ?? '');
  const [assigneeId, setAssigneeId] = useState(task.assignee_user_id ?? '');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>(
    (task.priority as 'low' | 'medium' | 'high' | 'urgent') ?? 'medium',
  );
  const [status, setStatus] = useState<'todo' | 'doing' | 'done' | 'blocked'>(
    (task.status as 'todo' | 'doing' | 'done' | 'blocked') ?? 'todo',
  );
  const [blockedReason, setBlockedReason] = useState(task.blocked_reason ?? '');
  const [dueAt, setDueAt] = useState(task.due_at ?? '');

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleSave() {
    setFormError(null);
    if (!title.trim()) return;
    if (status === 'blocked' && !blockedReason.trim()) {
      setFormError('Informe o motivo do bloqueio.');
      return;
    }
    onSave({
      title: title.trim(),
      description: description.trim() || null,
      stageId: stageId || null,
      assigneeUserId: assigneeId || null,
      priority,
      status,
      blockedReason: status === 'blocked' ? blockedReason.trim() : null,
      dueAt: dueAt || null,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 animate-[fadeIn_0.2s_ease-out] bg-black/20 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-[640px] max-h-[90vh] overflow-y-auto rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">Editar tarefa</h2>
          <button
            type="button"
            onClick={onClose}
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
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Título</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Descrição</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Detalhes, contexto..."
              className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Fase</label>
              <Select
                value={stageId}
                onChange={setStageId}
                options={[{ value: '', label: 'Sem fase' }, ...stageOptions]}
                placeholder="Fase"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Responsável</label>
              <Select
                value={assigneeId}
                onChange={setAssigneeId}
                options={[{ value: '', label: 'Sem responsável' }, ...memberOptions]}
                placeholder="Responsável"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Prioridade</label>
              <Select
                value={priority}
                onChange={(v) => setPriority(v as typeof priority)}
                options={TASK_PRIORITY_OPTIONS as unknown as { value: string; label: string }[]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Status</label>
              <Select
                value={status}
                onChange={(v) => setStatus(v as typeof status)}
                options={TASK_STATUS_OPTIONS as unknown as { value: string; label: string }[]}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Prazo</label>
              <DateInput value={dueAt} onChange={setDueAt} placeholder="dd/mm/aaaa" />
            </div>
          </div>

          {status === 'blocked' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Motivo do bloqueio</label>
              <textarea
                value={blockedReason}
                onChange={(e) => setBlockedReason(e.target.value)}
                rows={2}
                placeholder="Por que está travada?"
                className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-error-200)] bg-[var(--color-error-50)] px-4 py-2.5 text-[13px]"
            style={{ color: 'var(--color-error-600)' }}
          >
            {formError}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onDelete}
            className="text-[13px] font-medium text-[var(--color-error-600)] hover:underline"
          >
            Excluir
          </button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={handleStartTimer}
              disabled={startTimer.isPending}
              title="Iniciar cronômetro para esta tarefa"
            >
              <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M3 2v8l7-4-7-4z" />
              </svg>
              {startTimer.isPending ? 'Iniciando…' : 'Cronometrar esta tarefa'}
            </Button>
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} disabled={isSaving || !title.trim()}>
              {isSaving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
