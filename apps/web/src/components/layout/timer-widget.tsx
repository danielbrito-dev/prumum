'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

/* ── helpers ─────────────────────────────────────────────── */

function formatElapsed(startedAt: string, now: number): string {
  const start = new Date(startedAt).getTime();
  const diff = Math.max(0, Math.floor((now - start) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/* ── icons ───────────────────────────────────────────────── */

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" aria-hidden="true">
      <path d="M3 2v8l7-4-7-4z" />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" aria-hidden="true">
      <rect x="3" y="3" width="6" height="6" rx="1" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── component ───────────────────────────────────────────── */

export function TimerWidget() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const currentQuery = trpc.timeEntries.current.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId, refetchInterval: 60_000, refetchOnWindowFocus: true },
  );

  const utils = trpc.useUtils();
  const [showModal, setShowModal] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Tick do timer (1s) apenas quando tem entry ativa
  useEffect(() => {
    if (!currentQuery.data) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [currentQuery.data]);

  const stopMutation = trpc.timeEntries.stop.useMutation({
    onSuccess: () => {
      utils.timeEntries.current.invalidate();
      utils.timeEntries.list.invalidate();
      utils.timeEntries.summaryByProject.invalidate();
      utils.timeEntries.summaryByUser.invalidate();
    },
  });

  if (!companyId) return null;

  const active = currentQuery.data;

  if (active) {
    const elapsed = formatElapsed(active.started_at, now);
    const projectName = active.project_name ?? 'Projeto';
    return (
      <div
        className="hidden items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 sm:inline-flex"
        style={{ boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.04)' }}
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 animate-pulse rounded-full"
          style={{ backgroundColor: 'var(--color-success-600)' }}
        />
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
            {projectName}
          </span>
          <span className="font-mono text-[12.5px] font-semibold tabular-nums text-[var(--color-text-primary)]">
            {elapsed}
          </span>
        </div>
        <button
          type="button"
          onClick={() => stopMutation.mutate({ id: active.id, companyId })}
          disabled={stopMutation.isPending}
          title="Parar apontamento"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-error-600)] transition-colors hover:bg-[var(--color-error-100)]"
        >
          <StopIcon className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="hidden items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] sm:inline-flex"
      >
        <ClockIcon className="h-3.5 w-3.5" />
        Iniciar apontamento
      </button>
      {showModal && (
        <StartTimerModal companyId={companyId} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}

/* ── modal: iniciar apontamento ──────────────────────────── */

function StartTimerModal({ companyId, onClose }: { companyId: string; onClose: () => void }) {
  const projectsQuery = trpc.projects.list.useQuery({ companyId });
  const [projectId, setProjectId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const tasksQuery = trpc.tasks.list.useQuery(
    { companyId, projectId },
    { enabled: !!projectId },
  );

  const utils = trpc.useUtils();

  const startMutation = trpc.timeEntries.start.useMutation({
    onSuccess: () => {
      utils.timeEntries.current.invalidate();
      utils.timeEntries.list.invalidate();
      onClose();
    },
    onError: (err) => setError(err.message),
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const projectOptions = useMemo(() => {
    return (projectsQuery.data ?? []).map((p) => ({ value: p.id, label: p.name }));
  }, [projectsQuery.data]);

  const taskOptions = useMemo(() => {
    return (tasksQuery.data ?? []).map((t) => ({ value: t.id, label: t.title }));
  }, [tasksQuery.data]);

  function handleStart() {
    setError(null);
    if (!projectId) {
      setError('Selecione um projeto.');
      return;
    }
    startMutation.mutate({
      companyId,
      projectId,
      taskId: taskId || null,
      description: description.trim() || null,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            Iniciar apontamento
          </h2>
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
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Projeto</label>
            <Select
              value={projectId}
              onChange={(v) => {
                setProjectId(v);
                setTaskId('');
              }}
              options={projectOptions}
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

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="No que você está trabalhando?"
              className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
          </div>

          {error && <p className="text-[13px] text-[var(--color-error-600)]">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleStart} disabled={startMutation.isPending || !projectId}>
            {startMutation.isPending ? 'Iniciando…' : 'Iniciar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
