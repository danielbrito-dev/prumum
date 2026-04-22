'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Badge } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_TONES,
  formatMinutes,
} from '@/lib/project-labels';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type Task = RouterOutputs['tasks']['listMine'][number];
type Meeting = RouterOutputs['meetings']['upcomingForUser'][number];

/* ── helpers ─────────────────────────────────────────────── */

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function startOfWeekISO(): string {
  const now = new Date();
  const day = now.getDay(); // 0 = domingo
  const diff = (day === 0 ? -6 : 1) - day; // segunda = início
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString();
}

function endOfWeekISO(): string {
  const start = new Date(startOfWeekISO());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end.toISOString();
}

function in7DaysISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatDayMonthYear(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTimeHm(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function daysBetween(from: string, toISO: string): number {
  const a = new Date(from).setHours(0, 0, 0, 0);
  const b = new Date(toISO).setHours(0, 0, 0, 0);
  return Math.round((a - b) / 86400000);
}

function isOverdue(dueAt: string | null | undefined): boolean {
  if (!dueAt) return false;
  return dueAt < todayISO();
}

function isToday(dueAt: string | null | undefined): boolean {
  return dueAt === todayISO();
}

function isThisWeek(dueAt: string | null | undefined): boolean {
  if (!dueAt) return false;
  return dueAt >= todayISO() && dueAt <= in7DaysISO();
}

/* ── icons ───────────────────────────────────────────────── */

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 5.5V10l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.5 10l2.5 2.5L14 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <rect x="3" y="4" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 9h14M7 2v4M13 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function VisitIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path d="M3 17h14M4 17V9l6-5 6 5v8" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 17v-4h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6v5M10 13.5v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden="true">
      <path d="M4 2.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── page ────────────────────────────────────────────────── */

export default function PainelHome() {
  const { data: me } = trpc.auth.me.useQuery();
  const myUserId = me?.user?.id ?? null;

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: planInfo } = trpc.billing.getPlanInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: ambassadorInfo } = trpc.coupons.getAmbassadorInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: tasks } = trpc.tasks.listMine.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: upcomingMeetings } = trpc.meetings.upcomingForUser.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: projects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: currentTimer } = trpc.timeEntries.current.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId, refetchInterval: 60_000 },
  );

  const { data: weekEntries } = trpc.timeEntries.list.useQuery(
    {
      companyId: companyId!,
      userId: myUserId ?? undefined,
      from: startOfWeekISO(),
      to: endOfWeekISO(),
    },
    { enabled: !!companyId && !!myUserId },
  );

  /* ── derived ─────────────────────────────────────────── */

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    projects?.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const openTasks = useMemo(() => (tasks ?? []).filter((t) => t.status !== 'done'), [tasks]);

  const overdueTasks = useMemo(
    () => openTasks.filter((t) => isOverdue(t.due_at)).sort(byDueAsc),
    [openTasks],
  );
  const todayTasks = useMemo(
    () => openTasks.filter((t) => isToday(t.due_at)).sort(byDueAsc),
    [openTasks],
  );
  const weekTasks = useMemo(
    () => openTasks.filter((t) => isThisWeek(t.due_at) && !isToday(t.due_at)).sort(byDueAsc),
    [openTasks],
  );
  const laterTasks = useMemo(
    () => openTasks.filter((t) => !t.due_at || t.due_at > in7DaysISO()).sort(byCreated),
    [openTasks],
  );

  const weekTotalMinutes = useMemo(
    () => (weekEntries ?? []).reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0),
    [weekEntries],
  );

  const weekByProject = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const e of weekEntries ?? []) {
      if (!e.duration_minutes) continue;
      const sum = buckets.get(e.project_id) ?? 0;
      buckets.set(e.project_id, sum + e.duration_minutes);
    }
    return Array.from(buckets.entries())
      .map(([projectId, minutes]) => ({
        projectId,
        projectName: projectMap.get(projectId) ?? 'Projeto',
        minutes,
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [weekEntries, projectMap]);

  const nextMeeting = upcomingMeetings?.[0] ?? null;
  const meetingsThisWeek = useMemo(
    () =>
      (upcomingMeetings ?? []).filter((m) => {
        const scheduled = m.scheduled_at.slice(0, 10);
        return scheduled >= todayISO() && scheduled <= in7DaysISO();
      }),
    [upcomingMeetings],
  );

  const userName = me?.user?.name?.split(' ')[0] ?? 'você';

  const summaryLine = buildSummaryLine({
    overdueCount: overdueTasks.length,
    todayCount: todayTasks.length,
    nextMeeting,
  });

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Header */}
      <Reveal>
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
              Seu dia
            </p>
          </div>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            {getGreeting()}, {userName}.
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">{summaryLine}</p>
        </header>
      </Reveal>

      {/* Banners */}
      {planInfo && (planInfo.plan === 'free' || planInfo.plan === 'trial') && !planInfo.isAmbassador && (
        <Reveal delay={30}>
          <Link
            href="/painel/configuracoes"
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-info-200)] bg-[var(--color-info-50)] px-4 py-3 transition-all hover:border-[var(--color-info-300)] hover:shadow-[var(--shadow-sm)]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-[var(--color-info-600)]" fill="none">
              <path d="M4 11l2-6h4l2 6M5 8h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="14" r="1" fill="currentColor" />
            </svg>
            <span className="min-w-0 text-[13px] text-[var(--color-text-secondary)]">
              <span className="font-medium text-[var(--color-text-primary)]">Plano gratuito</span>
              {' · '}
              {planInfo.usage.clients}/{planInfo.limits.maxClients ?? '∞'} clientes
              {' · '}
              {planInfo.usage.projects}/{planInfo.limits.maxProjects ?? '∞'} projeto{(planInfo.limits.maxProjects ?? 2) > 1 ? 's' : ''}
            </span>
            <span className="ml-auto shrink-0 text-[12px] font-medium text-[var(--color-brand-accent)]">
              Fazer upgrade
            </span>
            <ArrowRightIcon className="h-3 w-3 shrink-0 text-[var(--color-brand-accent)]" />
          </Link>
        </Reveal>
      )}

      {ambassadorInfo && (
        <Reveal delay={30}>
          <Link
            href="/painel/configuracoes"
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border px-4 py-3 transition-all hover:shadow-[var(--shadow-sm)]"
            style={{ borderColor: 'color-mix(in oklab, var(--color-chip-warning-fg) 25%, transparent)', backgroundColor: 'var(--color-chip-warning-bg)' }}
          >
            <span className="text-[18px]">⭐</span>
            <span className="min-w-0 text-[13px] text-[var(--color-text-secondary)]">
              <span className="font-medium text-[var(--color-text-primary)]">Embaixador Prumum</span>
              {' · Cupom: '}
              <span className="font-mono font-semibold" style={{ color: 'var(--color-chip-accent-fg)' }}>{ambassadorInfo.couponCode}</span>
              {' · '}
              {ambassadorInfo.activeReferrals} indicado{ambassadorInfo.activeReferrals !== 1 ? 's' : ''}
            </span>
            <span className="ml-auto shrink-0 text-[12px] font-medium" style={{ color: 'var(--color-chip-warning-fg)' }}>
              Indicar mais
            </span>
            <span className="shrink-0" style={{ color: 'var(--color-chip-warning-fg)' }}>
              <ArrowRightIcon className="h-3 w-3" />
            </span>
          </Link>
        </Reveal>
      )}

      {/* Timer ativo em destaque */}
      {currentTimer && (
        <Reveal delay={60}>
          <ActiveTimerCard entry={currentTimer} />
        </Reveal>
      )}

      {/* 3 cards resumo */}
      <Reveal delay={80}>
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryCard
            tone="warning"
            icon={<CheckCircleIcon className="h-5 w-5" />}
            label="Para hoje"
            value={todayTasks.length}
            suffix={todayTasks.length === 1 ? 'tarefa' : 'tarefas'}
            hint={
              overdueTasks.length > 0
                ? `+ ${overdueTasks.length} atrasada${overdueTasks.length > 1 ? 's' : ''}`
                : todayTasks.length === 0
                  ? 'nada vencendo hoje'
                  : undefined
            }
            hintTone={overdueTasks.length > 0 ? 'error' : 'muted'}
          />
          <SummaryCard
            tone="info"
            icon={<ClockIcon className="h-5 w-5" />}
            label="Horas esta semana"
            value={formatMinutes(weekTotalMinutes)}
            suffix={weekByProject.length === 1 ? 'em 1 projeto' : `em ${weekByProject.length} projetos`}
            hint={currentTimer ? 'cronômetro rodando' : undefined}
            hintTone="success"
          />
          <SummaryCard
            tone="accent"
            icon={nextMeeting?.kind === 'visit' ? <VisitIcon className="h-5 w-5" /> : <CalendarIcon className="h-5 w-5" />}
            label={nextMeeting?.kind === 'visit' ? 'Próxima visita' : 'Próxima reunião'}
            value={
              nextMeeting
                ? `${formatDateShort(nextMeeting.scheduled_at)} · ${formatTimeHm(nextMeeting.scheduled_at)}`
                : '—'
            }
            suffix={nextMeeting?.title ?? 'nada marcado em 7 dias'}
            href={nextMeeting && nextMeeting.project_id ? `/painel/projetos/${nextMeeting.project_id}/reunioes` : undefined}
          />
        </div>
      </Reveal>

      {/* Grid principal */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* LEFT — minhas tarefas */}
        <Reveal delay={100}>
          <section className="flex flex-col gap-4">
            <SectionHeader
              title="Minhas tarefas"
              total={openTasks.length}
              actionLabel="Ver todas"
              actionHref="/painel/minhas-tarefas"
            />

            {openTasks.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: 'var(--color-chip-success-bg)', color: 'var(--color-chip-success-fg)' }}
                >
                  <CheckCircleIcon className="h-6 w-6" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-[14px] font-medium text-[var(--color-text-primary)]">
                    Nada em aberto.
                  </p>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">
                    Bom trabalho. Aproveite pra respirar.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {overdueTasks.length > 0 && (
                  <TaskBucket
                    label="Atrasadas"
                    tone="error"
                    icon={<AlertIcon className="h-3.5 w-3.5" />}
                    tasks={overdueTasks.slice(0, 5)}
                    projectMap={projectMap}
                    highlightDue
                  />
                )}
                {todayTasks.length > 0 && (
                  <TaskBucket
                    label="Hoje"
                    tone="warning"
                    tasks={todayTasks.slice(0, 5)}
                    projectMap={projectMap}
                  />
                )}
                {weekTasks.length > 0 && (
                  <TaskBucket
                    label="Próximos 7 dias"
                    tone="info"
                    tasks={weekTasks.slice(0, 5)}
                    projectMap={projectMap}
                  />
                )}
                {laterTasks.length > 0 &&
                  overdueTasks.length + todayTasks.length + weekTasks.length < 8 && (
                    <TaskBucket
                      label="Depois"
                      tone="muted"
                      tasks={laterTasks.slice(0, 4)}
                      projectMap={projectMap}
                    />
                  )}
              </div>
            )}
          </section>
        </Reveal>

        {/* RIGHT — agenda + horas */}
        <Reveal delay={120}>
          <aside className="flex flex-col gap-6">
            {/* Reuniões */}
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Próximos 7 dias"
                total={meetingsThisWeek.length}
                compact
              />
              {meetingsThisWeek.length === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] px-4 py-5 text-center text-[12.5px] text-[var(--color-text-tertiary)]">
                  Nada marcado.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {meetingsThisWeek.slice(0, 4).map((m) => (
                    <MeetingItem key={m.id} meeting={m} />
                  ))}
                </div>
              )}
            </section>

            {/* Horas por projeto */}
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Horas por projeto"
                subtitle={formatMinutes(weekTotalMinutes)}
                compact
                actionLabel="Apontamentos"
                actionHref="/painel/apontamentos"
              />
              {weekByProject.length === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] px-4 py-5 text-center text-[12.5px] text-[var(--color-text-tertiary)]">
                  Nenhum apontamento esta semana.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {weekByProject.slice(0, 5).map((row) => {
                    const pct = weekTotalMinutes > 0 ? Math.round((row.minutes / weekTotalMinutes) * 100) : 0;
                    return (
                      <div
                        key={row.projectId}
                        className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <Link
                            href={`/painel/projetos/${row.projectId}/horas`}
                            className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-accent)]"
                          >
                            {row.projectName}
                          </Link>
                          <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[var(--color-text-primary)]">
                            {formatMinutes(row.minutes)}
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-bg-surface-subtle)]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: 'var(--color-brand-accent)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </aside>
        </Reveal>
      </div>
    </div>
  );
}

/* ── sub-components ──────────────────────────────────────── */

function byDueAsc(a: Task, b: Task): number {
  const ad = a.due_at ?? '9999-12-31';
  const bd = b.due_at ?? '9999-12-31';
  return ad.localeCompare(bd);
}

function byCreated(a: Task, b: Task): number {
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

function buildSummaryLine({
  overdueCount,
  todayCount,
  nextMeeting,
}: {
  overdueCount: number;
  todayCount: number;
  nextMeeting: Meeting | null;
}): string {
  const parts: string[] = [];
  if (overdueCount > 0) {
    parts.push(`${overdueCount} tarefa${overdueCount > 1 ? 's' : ''} atrasada${overdueCount > 1 ? 's' : ''}`);
  }
  if (todayCount > 0) {
    parts.push(`${todayCount} para hoje`);
  }
  if (nextMeeting) {
    const when = nextMeeting.scheduled_at.slice(0, 10) === todayISO() ? 'hoje' : `${formatDateShort(nextMeeting.scheduled_at)}`;
    parts.push(`${nextMeeting.kind === 'visit' ? 'visita' : 'reunião'} ${when} às ${formatTimeHm(nextMeeting.scheduled_at)}`);
  }
  if (parts.length === 0) return 'Sem pendências para hoje.';
  return parts.join(' · ');
}

function ActiveTimerCard({ entry }: { entry: NonNullable<RouterOutputs['timeEntries']['current']> }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(entry.started_at).getTime()) / 1000)),
  );
  const utils = trpc.useUtils();

  const stopMutation = trpc.timeEntries.stop.useMutation({
    onSuccess: () => {
      utils.timeEntries.current.invalidate();
      utils.timeEntries.list.invalidate();
    },
  });

  useEffect(() => {
    const start = new Date(entry.started_at).getTime();
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [entry.started_at]);

  const hh = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <div
      className="flex flex-col gap-3 rounded-[var(--radius-xl)] border px-5 py-4 sm:flex-row sm:items-center"
      style={{
        borderColor: 'color-mix(in oklab, var(--color-success-600) 40%, var(--color-border-default))',
        backgroundColor: 'color-mix(in oklab, var(--color-success-600) 4%, var(--color-bg-surface))',
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--color-success-100)', color: 'var(--color-success-600)' }}
          aria-hidden="true"
        >
          <span
            className="absolute inset-0 animate-ping rounded-full opacity-40"
            style={{ backgroundColor: 'var(--color-success-600)' }}
          />
          <ClockIcon className="relative h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--color-success-600)' }}>
            Cronometrando
          </p>
          <p className="mt-0.5 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
            {entry.project_name ?? 'Projeto'}
            {entry.task_title ? <span className="font-normal text-[var(--color-text-secondary)]"> · {entry.task_title}</span> : null}
          </p>
          {entry.description && (
            <p className="truncate text-[12px] text-[var(--color-text-tertiary)]">{entry.description}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 sm:gap-4">
        <span
          className="rounded-[var(--radius-md)] border px-3 py-1.5 font-mono text-[18px] font-semibold tabular-nums"
          style={{
            borderColor: 'var(--color-success-200)',
            backgroundColor: 'var(--color-bg-surface)',
            color: 'var(--color-success-600)',
          }}
        >
          {hh}:{mm}:{ss}
        </span>
        <button
          type="button"
          onClick={() => stopMutation.mutate({ id: entry.id, companyId: entry.company_id })}
          disabled={stopMutation.isPending}
          className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border px-3.5 text-[13px] font-medium transition-colors hover:bg-[var(--color-error-50)] disabled:opacity-50"
          style={{ borderColor: 'var(--color-error-200)', color: 'var(--color-error-600)' }}
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor" aria-hidden="true">
            <rect x="3" y="3" width="6" height="6" rx="1" />
          </svg>
          Parar
        </button>
      </div>
    </div>
  );
}

function SummaryCard({
  tone,
  icon,
  label,
  value,
  suffix,
  hint,
  hintTone = 'muted',
  href,
}: {
  tone: 'warning' | 'info' | 'accent';
  icon: React.ReactNode;
  label: string;
  value: number | string;
  suffix?: string;
  hint?: string;
  hintTone?: 'success' | 'error' | 'muted';
  href?: string;
}) {
  const palette =
    tone === 'warning'
      ? { color: 'var(--color-chip-warning-fg)', bg: 'var(--color-chip-warning-bg)' }
      : tone === 'info'
        ? { color: 'var(--color-chip-info-fg)', bg: 'var(--color-chip-info-bg)' }
        : { color: 'var(--color-brand-accent)', bg: 'color-mix(in oklab, var(--color-brand-accent) 12%, transparent)' };

  const hintColor =
    hintTone === 'success' ? 'var(--color-success-600)' : hintTone === 'error' ? 'var(--color-error-600)' : 'var(--color-text-tertiary)';

  const body = (
    <div
      className={`flex items-start gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 transition-all duration-200 ${
        href ? 'group-hover:-translate-y-px group-hover:border-[var(--color-border-strong)] group-hover:shadow-[var(--shadow-md)]' : ''
      }`}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
        style={{ backgroundColor: palette.bg, color: palette.color }}
      >
        {icon}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
          {label}
        </p>
        <p className="font-[var(--font-display)] text-[22px] font-semibold leading-tight text-[var(--color-text-primary)] sm:text-[24px]">
          {value}
        </p>
        {suffix && (
          <p className="truncate text-[12.5px] text-[var(--color-text-secondary)]">{suffix}</p>
        )}
        {hint && (
          <p className="mt-0.5 text-[11.5px] font-medium" style={{ color: hintColor }}>
            {hint}
          </p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="group block">
        {body}
      </Link>
    );
  }
  return body;
}

function SectionHeader({
  title,
  subtitle,
  total,
  actionLabel,
  actionHref,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  total?: number;
  actionLabel?: string;
  actionHref?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
      <p
        className={`font-semibold uppercase tracking-[0.12em] ${compact ? 'text-[10px]' : 'text-[11px]'}`}
        style={{ color: 'var(--color-brand-accent)' }}
      >
        {title}
      </p>
      {typeof total === 'number' && (
        <span
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
            color: 'var(--color-brand-accent)',
          }}
        >
          {total}
        </span>
      )}
      {subtitle && (
        <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">{subtitle}</span>
      )}
      <span className="h-px flex-1 bg-[var(--color-border-default)]" />
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="group inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-brand-accent)]"
        >
          {actionLabel}
          <ArrowRightIcon className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function TaskBucket({
  label,
  tone,
  tasks,
  projectMap,
  icon,
  highlightDue = false,
}: {
  label: string;
  tone: 'error' | 'warning' | 'info' | 'muted';
  tasks: Task[];
  projectMap: Map<string, string>;
  icon?: React.ReactNode;
  highlightDue?: boolean;
}) {
  const palette =
    tone === 'error'
      ? { color: 'var(--color-error-600)', bg: 'var(--color-error-100)' }
      : tone === 'warning'
        ? { color: 'var(--color-chip-warning-fg)', bg: 'var(--color-chip-warning-bg)' }
        : tone === 'info'
          ? { color: 'var(--color-chip-info-fg)', bg: 'var(--color-chip-info-bg)' }
          : { color: 'var(--color-text-tertiary)', bg: 'var(--color-bg-surface-subtle)' };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]"
          style={{ backgroundColor: palette.bg, color: palette.color }}
        >
          {icon}
          {label}
        </span>
        <span className="text-[11px] text-[var(--color-text-tertiary)]">{tasks.length}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} projectMap={projectMap} highlightDue={highlightDue} />
        ))}
      </div>
    </div>
  );
}

function TaskRow({
  task,
  projectMap,
  highlightDue,
}: {
  task: Task;
  projectMap: Map<string, string>;
  highlightDue?: boolean;
}) {
  const overdue = isOverdue(task.due_at);
  const projectName = projectMap.get(task.project_id) ?? 'Projeto';

  return (
    <Link
      href={`/painel/projetos/${task.project_id}/tarefas`}
      className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3.5 py-2.5 transition-colors hover:border-[var(--color-border-strong)]"
    >
      <span
        className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]"
      >
        {task.title}
      </span>
      <span className="hidden min-w-0 max-w-[180px] truncate text-[11.5px] text-[var(--color-text-tertiary)] sm:inline">
        {projectName}
      </span>
      {task.priority !== 'medium' && (
        <Badge tone={TASK_PRIORITY_TONES[task.priority] ?? 'neutral'}>
          {TASK_PRIORITY_LABELS[task.priority] ?? task.priority}
        </Badge>
      )}
      {task.due_at && (
        <span
          className="shrink-0 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium"
          style={{
            backgroundColor: highlightDue || overdue ? 'var(--color-error-100)' : 'var(--color-bg-surface-subtle)',
            color: highlightDue || overdue ? 'var(--color-error-600)' : 'var(--color-text-tertiary)',
          }}
          title={formatDayMonthYear(task.due_at)}
        >
          {overdue ? `${Math.abs(daysBetween(todayISO(), task.due_at))}d atrás` : formatDateShort(task.due_at)}
        </span>
      )}
    </Link>
  );
}

function MeetingItem({ meeting }: { meeting: Meeting }) {
  const isVisit = meeting.kind === 'visit';
  const dateLabel = formatDateShort(meeting.scheduled_at);
  const timeLabel = formatTimeHm(meeting.scheduled_at);

  return (
    <Link
      href={meeting.project_id ? `/painel/projetos/${meeting.project_id}/reunioes` : '/painel'}
      className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2.5 transition-colors hover:border-[var(--color-border-strong)]"
    >
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
        style={{
          backgroundColor: isVisit ? 'var(--color-chip-accent-bg)' : 'var(--color-chip-info-bg)',
          color: isVisit ? 'var(--color-chip-accent-fg)' : 'var(--color-chip-info-fg)',
        }}
      >
        {isVisit ? <VisitIcon className="h-4 w-4" /> : <CalendarIcon className="h-4 w-4" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[12.5px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
          {meeting.title}
        </span>
        <span className="text-[11px] text-[var(--color-text-secondary)]">
          {dateLabel} · {timeLabel}
          {meeting.location ? <> · {meeting.location}</> : null}
        </span>
      </div>
    </Link>
  );
}
