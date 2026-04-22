'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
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
type Installment = RouterOutputs['contractInstallments']['listByCompany'][number];
type Task = RouterOutputs['tasks']['list'][number];
type PendingStage = RouterOutputs['projectStages']['listPendingApprovalForCompany'][number];
type HoursByUser = RouterOutputs['timeEntries']['summaryByUser'][number];

type Member = {
  id: string;
  role: string;
  status: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

/* ── helpers ─────────────────────────────────────────────── */

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function in30DaysISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

function monthRangeISO(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function daysUntil(dateISO: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateISO}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

/* ── icons ───────────────────────────────────────────────── */

function CoinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 5.5v9M12.5 7.5H8.5a1.5 1.5 0 0 0 0 3h3a1.5 1.5 0 0 1 0 3H7.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path d="M3 17V5h8v12M11 17V9h6v8M3 17h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 8h2M6 11h2M6 14h2M14 12h1M14 15h1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function TeamIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 17c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="14" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M14 13.5c2 0 3.5 1.5 3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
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

export default function GestaoPage() {
  const router = useRouter();

  const { data: me, isLoading: loadingMe } = trpc.auth.me.useQuery();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const role = myMembership?.role ?? null;
  const canView = role === 'owner' || role === 'admin';

  useEffect(() => {
    if (!loadingMe && role && !canView) {
      router.replace('/painel');
    }
  }, [loadingMe, role, canView, router]);

  const { start: monthStart, end: monthEnd } = useMemo(() => monthRangeISO(), []);

  /* ── queries ─────────────────────────────────────────── */

  const { data: installments } = trpc.contractInstallments.listByCompany.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  const { data: pendingApprovals } = trpc.projectStages.listPendingApprovalForCompany.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  const { data: blockedTasks } = trpc.tasks.list.useQuery(
    { companyId: companyId!, status: 'blocked' },
    { enabled: !!companyId && canView },
  );

  const { data: allTasks } = trpc.tasks.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  const { data: projects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  const { data: clients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  const { data: hoursByUser } = trpc.timeEntries.summaryByUser.useQuery(
    { companyId: companyId!, from: monthStart, to: monthEnd },
    { enabled: !!companyId && canView },
  );

  const { data: members } = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canView },
  );

  /* ── derived ─────────────────────────────────────────── */

  const activeProjects = useMemo(
    () => (projects ?? []).filter((p) => p.status === 'active'),
    [projects],
  );

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    projects?.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const memberOptions = useMemo(() => {
    const list = (members as unknown as Member[] | undefined) ?? [];
    return list.filter((m) => m.status === 'active' && m.user);
  }, [members]);

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    memberOptions.forEach((m) => m.user && map.set(m.user.id, m.user.name));
    return map;
  }, [memberOptions]);

  const financials = useMemo(() => {
    const list = installments ?? [];
    const today = todayISO();
    const plus30 = in30DaysISO();

    const monthStartDay = monthStart.slice(0, 10);
    const monthEndDay = monthEnd.slice(0, 10);

    let receivedMonth = 0;
    let toReceive30 = 0;
    let overdueTotal = 0;
    let overdueCount = 0;
    let pendingCount = 0;

    for (const i of list) {
      if (i.status === 'paid' && i.paid_at) {
        const paid = i.paid_at.slice(0, 10);
        if (paid >= monthStartDay && paid <= monthEndDay) receivedMonth += Number(i.value ?? 0);
      }
      if (i.status === 'pending') {
        pendingCount += 1;
        if (i.due_date < today) {
          overdueTotal += Number(i.value ?? 0);
          overdueCount += 1;
        } else if (i.due_date <= plus30) {
          toReceive30 += Number(i.value ?? 0);
        }
      }
    }

    return { receivedMonth, toReceive30, overdueTotal, overdueCount, pendingCount };
  }, [installments, monthStart, monthEnd]);

  const overdueInstallments = useMemo(() => {
    const today = todayISO();
    return (installments ?? [])
      .filter((i) => i.status === 'pending' && i.due_date < today)
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 5);
  }, [installments]);

  const overdueStages = useMemo(
    () =>
      (pendingApprovals ?? []).filter(
        (s) => s.approval_deadline && s.approval_deadline < todayISO(),
      ),
    [pendingApprovals],
  );

  const tasksByAssignee = useMemo(() => {
    const buckets = new Map<string | null, Task[]>();
    for (const t of allTasks ?? []) {
      if (t.status === 'done') continue;
      const arr = buckets.get(t.assignee_user_id) ?? [];
      arr.push(t);
      buckets.set(t.assignee_user_id, arr);
    }
    return buckets;
  }, [allTasks]);

  const teamRows = useMemo(() => {
    // Linha por membro ativo, mostrando horas do mês + tarefas em aberto
    const hoursMap = new Map<string, number>();
    for (const h of hoursByUser ?? []) hoursMap.set(h.userId, h.totalMinutes);

    const rows = memberOptions
      .map((m) => {
        const userId = m.user!.id;
        const tasks = tasksByAssignee.get(userId) ?? [];
        const overdue = tasks.filter((t) => t.due_at && t.due_at < todayISO()).length;
        return {
          userId,
          userName: m.user!.name,
          role: m.role,
          minutes: hoursMap.get(userId) ?? 0,
          openTasks: tasks.length,
          overdueTasks: overdue,
        };
      })
      .sort((a, b) => b.minutes - a.minutes || b.openTasks - a.openTasks);

    // Adicionar entradas de users que apontaram mas não estão no memberOptions ativos (caso raro)
    for (const h of hoursByUser ?? []) {
      if (!rows.some((r) => r.userId === h.userId)) {
        rows.push({
          userId: h.userId,
          userName: h.userName,
          role: '—',
          minutes: h.totalMinutes,
          openTasks: 0,
          overdueTasks: 0,
        });
      }
    }

    return rows;
  }, [memberOptions, tasksByAssignee, hoursByUser]);

  const totalTeamMinutes = useMemo(
    () => teamRows.reduce((sum, r) => sum + r.minutes, 0),
    [teamRows],
  );
  const maxTeamMinutes = useMemo(
    () => teamRows.reduce((max, r) => Math.max(max, r.minutes), 0),
    [teamRows],
  );

  /* ── render ──────────────────────────────────────────── */

  if (loadingMe || !companyId) {
    return (
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
        <div className="h-8 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-4 py-20 text-center">
        <AlertIcon className="h-8 w-8 text-[var(--color-text-tertiary)]" />
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          Esta área é restrita aos administradores do escritório.
        </p>
      </div>
    );
  }

  const clientsCount = clients?.length ?? 0;
  const activeContractsCount = new Set((installments ?? []).map((i) => i.contract_id)).size;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Header */}
      <Reveal>
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
              Gestão
            </p>
          </div>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Visão gerencial
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Saúde financeira, operacional e do time em um só lugar. {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}.
          </p>
        </header>
      </Reveal>

      {/* 1. Pulso financeiro */}
      <Reveal delay={40}>
        <section className="flex flex-col gap-4">
          <SectionTitle icon={<CoinIcon className="h-4 w-4" />} title="Pulso financeiro" hint="Valores em BRL" />
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              tone="success"
              label="Recebido no mês"
              value={formatCurrency(financials.receivedMonth)}
              hint={`${activeContractsCount} contrato${activeContractsCount !== 1 ? 's' : ''} ativo${activeContractsCount !== 1 ? 's' : ''}`}
            />
            <MetricCard
              tone="info"
              label="A receber (30 dias)"
              value={formatCurrency(financials.toReceive30)}
              hint={`${financials.pendingCount} parcela${financials.pendingCount !== 1 ? 's' : ''} em aberto`}
              href="/painel/financeiro/contas-a-receber"
            />
            <MetricCard
              tone={financials.overdueCount > 0 ? 'error' : 'muted'}
              label="Atrasadas"
              value={formatCurrency(financials.overdueTotal)}
              hint={
                financials.overdueCount === 0
                  ? 'nenhuma em atraso'
                  : `${financials.overdueCount} parcela${financials.overdueCount > 1 ? 's' : ''} vencida${financials.overdueCount > 1 ? 's' : ''}`
              }
              href={financials.overdueCount > 0 ? '/painel/financeiro/contas-a-receber' : undefined}
            />
            <MetricCard
              tone="accent"
              label="Clientes"
              value={clientsCount}
              hint={`${activeProjects.length} projeto${activeProjects.length !== 1 ? 's' : ''} ativo${activeProjects.length !== 1 ? 's' : ''}`}
              href="/painel/clientes"
            />
          </div>

          {overdueInstallments.length > 0 && (
            <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] border border-[var(--color-error-200)] bg-[var(--color-error-50)] p-4">
              <div className="flex items-center gap-2" style={{ color: 'var(--color-error-600)' }}>
                <AlertIcon className="h-4 w-4" />
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em]">
                  Parcelas atrasadas
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                {overdueInstallments.map((i) => (
                  <OverdueInstallmentRow key={i.id} installment={i} />
                ))}
              </div>
            </div>
          )}
        </section>
      </Reveal>

      {/* 2. Saúde dos projetos */}
      <Reveal delay={60}>
        <section className="flex flex-col gap-4">
          <SectionTitle icon={<BuildingIcon className="h-4 w-4" />} title="Saúde dos projetos" />
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              tone="info"
              label="Projetos ativos"
              value={activeProjects.length}
              hint={`${projects?.length ?? 0} no total`}
              href="/painel/projetos"
            />
            <MetricCard
              tone={pendingApprovals && pendingApprovals.length > 0 ? 'warning' : 'muted'}
              label="Aprovações de fase"
              value={pendingApprovals?.length ?? 0}
              hint={
                overdueStages.length > 0
                  ? `${overdueStages.length} com prazo estourado`
                  : 'aguardando cliente'
              }
            />
            <MetricCard
              tone={blockedTasks && blockedTasks.length > 0 ? 'error' : 'muted'}
              label="Tarefas bloqueadas"
              value={blockedTasks?.length ?? 0}
              hint="precisam de desbloqueio"
            />
            <MetricCard
              tone="accent"
              label="Tarefas em aberto"
              value={(allTasks ?? []).filter((t) => t.status !== 'done').length}
              hint={`${(allTasks ?? []).filter((t) => t.status === 'done').length} concluídas`}
            />
          </div>
        </section>
      </Reveal>

      {/* 3. Equipe */}
      <Reveal delay={80}>
        <section className="flex flex-col gap-4">
          <SectionTitle
            icon={<TeamIcon className="h-4 w-4" />}
            title="Equipe"
            hint={`${formatMinutes(totalTeamMinutes)} no mês`}
          />
          {teamRows.length === 0 ? (
            <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] px-4 py-6 text-center text-[13px] text-[var(--color-text-tertiary)]">
              Nenhum membro ativo.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
              {teamRows.map((row) => {
                const pct = maxTeamMinutes > 0 ? Math.round((row.minutes / maxTeamMinutes) * 100) : 0;
                return (
                  <div
                    key={row.userId}
                    className="grid items-center gap-3 py-2"
                    style={{ gridTemplateColumns: '1fr minmax(120px, 1fr) auto auto' }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase"
                        style={{
                          backgroundColor: 'var(--color-bg-surface-subtle)',
                          color: 'var(--color-text-secondary)',
                        }}
                        aria-hidden="true"
                      >
                        {row.userName.slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)]">
                          {row.userName}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-tertiary)] capitalize">
                          {row.role === 'owner' ? 'dono' : row.role === 'admin' ? 'admin' : row.role === 'member' ? 'membro' : row.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--color-bg-surface-subtle)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: 'var(--color-brand-accent)' }}
                        />
                      </div>
                      <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[var(--color-text-primary)]">
                        {formatMinutes(row.minutes)}
                      </span>
                    </div>

                    <span className="shrink-0 text-[12px] text-[var(--color-text-secondary)]">
                      {row.openTasks} aberta{row.openTasks !== 1 ? 's' : ''}
                    </span>
                    <span
                      className="shrink-0 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: row.overdueTasks > 0 ? 'var(--color-error-100)' : 'transparent',
                        color: row.overdueTasks > 0 ? 'var(--color-error-600)' : 'var(--color-text-tertiary)',
                        minWidth: 70,
                        textAlign: 'center',
                      }}
                    >
                      {row.overdueTasks > 0 ? `${row.overdueTasks} atrasada${row.overdueTasks > 1 ? 's' : ''}` : 'em dia'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </Reveal>

      {/* 4. Ações do time */}
      <Reveal delay={100}>
        <section className="flex flex-col gap-4">
          <SectionTitle icon={<AlertIcon className="h-4 w-4" />} title="Ações do time" hint="Requer atenção" />

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Aprovações pendentes */}
            <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                  Aguardando o cliente
                </p>
                <span className="text-[11px] text-[var(--color-text-tertiary)]">
                  {pendingApprovals?.length ?? 0} fase{(pendingApprovals?.length ?? 0) !== 1 ? 's' : ''}
                </span>
              </div>
              {(pendingApprovals?.length ?? 0) === 0 ? (
                <p className="text-[12.5px] text-[var(--color-text-tertiary)]">
                  Nenhuma aprovação pendente.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {pendingApprovals!.slice(0, 5).map((s) => (
                    <PendingStageRow key={s.id} stage={s} />
                  ))}
                </div>
              )}
            </div>

            {/* Tarefas bloqueadas */}
            <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                  Tarefas bloqueadas
                </p>
                <span className="text-[11px] text-[var(--color-text-tertiary)]">
                  {blockedTasks?.length ?? 0}
                </span>
              </div>
              {(blockedTasks?.length ?? 0) === 0 ? (
                <p className="text-[12.5px] text-[var(--color-text-tertiary)]">
                  Ninguém travado no momento.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {blockedTasks!.slice(0, 5).map((t) => (
                    <BlockedTaskRow
                      key={t.id}
                      task={t}
                      projectName={projectMap.get(t.project_id) ?? 'Projeto'}
                      assigneeName={t.assignee_user_id ? memberMap.get(t.assignee_user_id) ?? null : null}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}

/* ── sub-components ──────────────────────────────────────── */

function SectionTitle({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)]"
        style={{
          backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
          color: 'var(--color-brand-accent)',
        }}
        aria-hidden="true"
      >
        {icon}
      </span>
      <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">{title}</h2>
      {hint && (
        <span className="text-[12px] text-[var(--color-text-tertiary)]">· {hint}</span>
      )}
      <span className="h-px flex-1 bg-[var(--color-border-default)]" />
    </div>
  );
}

function MetricCard({
  tone,
  label,
  value,
  hint,
  href,
}: {
  tone: 'success' | 'info' | 'warning' | 'error' | 'accent' | 'muted';
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
}) {
  const palette =
    tone === 'success'
      ? { color: 'var(--color-success-600)', bg: 'var(--color-success-100)' }
      : tone === 'info'
        ? { color: 'var(--color-chip-info-fg)', bg: 'var(--color-chip-info-bg)' }
        : tone === 'warning'
          ? { color: 'var(--color-chip-warning-fg)', bg: 'var(--color-chip-warning-bg)' }
          : tone === 'error'
            ? { color: 'var(--color-error-600)', bg: 'var(--color-error-100)' }
            : tone === 'accent'
              ? { color: 'var(--color-brand-accent)', bg: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)' }
              : { color: 'var(--color-text-tertiary)', bg: 'var(--color-bg-surface-subtle)' };

  const body = (
    <div
      className={`flex flex-col gap-1 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 transition-all ${
        href ? 'group-hover:-translate-y-px group-hover:border-[var(--color-border-strong)] group-hover:shadow-[var(--shadow-md)]' : ''
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex h-6 items-center rounded-full px-2 text-[10px] font-semibold uppercase tracking-[0.08em]"
          style={{ backgroundColor: palette.bg, color: palette.color }}
        >
          {label}
        </span>
      </div>
      <p className="mt-2 font-[var(--font-display)] text-[22px] font-semibold leading-tight text-[var(--color-text-primary)] sm:text-[24px]">
        {value}
      </p>
      {hint && <p className="text-[12px] text-[var(--color-text-secondary)]">{hint}</p>}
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

function OverdueInstallmentRow({ installment }: { installment: Installment }) {
  const days = Math.abs(daysUntil(installment.due_date));
  const projectName = (installment as unknown as { project_name?: string | null }).project_name ?? null;
  const clientName = (installment as unknown as { client_name?: string | null }).client_name ?? null;
  return (
    <Link
      href="/painel/financeiro/contas-a-receber"
      className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-200)] bg-[var(--color-bg-surface)] px-3 py-2 transition-colors hover:border-[var(--color-error-600)]"
    >
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--color-text-primary)]">
        {installment.description ?? 'Parcela'}
        {clientName ? <span className="font-normal text-[var(--color-text-secondary)]"> · {clientName}</span> : null}
        {!clientName && projectName ? <span className="font-normal text-[var(--color-text-secondary)]"> · {projectName}</span> : null}
      </span>
      <span className="shrink-0 text-[12px] font-semibold tabular-nums" style={{ color: 'var(--color-error-600)' }}>
        {formatCurrency(Number(installment.value ?? 0))}
      </span>
      <span
        className="shrink-0 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium"
        style={{ backgroundColor: 'var(--color-error-100)', color: 'var(--color-error-600)' }}
      >
        {days}d atrás
      </span>
    </Link>
  );
}

function PendingStageRow({ stage }: { stage: PendingStage }) {
  const deadline = stage.approval_deadline;
  const overdue = deadline ? deadline < todayISO() : false;

  return (
    <Link
      href={`/painel/projetos/${stage.project_id}`}
      className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 transition-colors hover:border-[var(--color-border-strong)]"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
          {stage.name}
        </p>
        <p className="truncate text-[11.5px] text-[var(--color-text-tertiary)]">
          {stage.project_name}
          {stage.approval_status === 'revision_requested' ? ' · revisão solicitada' : ' · aguardando aprovação'}
        </p>
      </div>
      {deadline && (
        <span
          className="shrink-0 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium"
          style={{
            backgroundColor: overdue ? 'var(--color-error-100)' : 'var(--color-bg-surface-subtle)',
            color: overdue ? 'var(--color-error-600)' : 'var(--color-text-tertiary)',
          }}
        >
          {overdue ? `${Math.abs(daysUntil(deadline))}d atrás` : formatDateShort(deadline)}
        </span>
      )}
    </Link>
  );
}

function BlockedTaskRow({
  task,
  projectName,
  assigneeName,
}: {
  task: Task;
  projectName: string;
  assigneeName: string | null;
}) {
  return (
    <Link
      href={`/painel/projetos/${task.project_id}/tarefas`}
      className="group flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 transition-colors hover:border-[var(--color-border-strong)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
            {task.title}
          </p>
          {task.priority !== 'medium' && (
            <Badge tone={TASK_PRIORITY_TONES[task.priority] ?? 'neutral'}>
              {TASK_PRIORITY_LABELS[task.priority] ?? task.priority}
            </Badge>
          )}
        </div>
        <p className="truncate text-[11.5px] text-[var(--color-text-tertiary)]">
          {projectName}
          {assigneeName ? ` · ${assigneeName}` : ''}
        </p>
        {task.blocked_reason && (
          <p className="mt-1 line-clamp-2 rounded-[var(--radius-sm)] bg-[var(--color-error-100)] px-2 py-1 text-[11px]" style={{ color: 'var(--color-error-600)' }}>
            {task.blocked_reason}
          </p>
        )}
      </div>
      <ArrowRightIcon className="mt-1.5 h-3 w-3 shrink-0 text-[var(--color-text-tertiary)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
