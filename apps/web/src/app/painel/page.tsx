'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Badge, Select } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  PROJECT_PRIORITY_LABELS,
  PROJECT_PRIORITY_OPTIONS,
  PROJECT_PRIORITY_TONES,
} from '@/lib/project-labels';

const PRIORITY_BORDER_COLORS: Record<string, string | null> = {
  urgent: 'var(--color-error-500)',
  high: 'var(--color-warning-500)',
  medium: null,
  low: 'var(--color-text-tertiary)',
};

type RouterOutputs = inferRouterOutputs<AppRouter>;
type ProjectListItem = RouterOutputs['projects']['list'][number];
type ClientListItem = RouterOutputs['clients']['list'][number];
type StageListItem = RouterOutputs['companyStages']['list'][number];

/* ── helpers ─────────────────────────────────────────────── */

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_CONFIG: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  active: { tone: 'success', label: 'Ativo' },
  paused: { tone: 'warning', label: 'Pausado' },
  completed: { tone: 'info', label: 'Concluído' },
  archived: { tone: 'neutral', label: 'Arquivado' },
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

/* ── icons ───────────────────────────────────────────────── */

function CubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 22V12M12 12L3 7M12 12l9-5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function PeopleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="9" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 21c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="17" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M17 15c2.5 0 4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 21c0-3.9 3.6-7 8-7s8 3.1 8 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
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

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden="true">
      <path d="M4 2.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="2" y="6" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2 10h20" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17" cy="14" r="1" fill="currentColor" />
      <path d="M6 6V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function AlertCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7v6M12 16v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 12l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/* ── page ────────────────────────────────────────────────── */

export default function PainelHome() {
  const { data: me } = trpc.auth.me.useQuery();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: projects, isLoading: loadingProjects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: clients, isLoading: loadingClients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: stages } = trpc.companyStages.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: members, isLoading: loadingMembers } = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: planInfo } = trpc.billing.getPlanInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: ambassadorInfo } = trpc.coupons.getAmbassadorInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: upcomingMeetings } = trpc.meetings.upcomingForUser.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    clients?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [clients]);

  const activeMembers = useMemo(() => {
    if (!members) return [];
    return (members as unknown as Member[]).filter((m) => m.status === 'active');
  }, [members]);

  const recentProjects = useMemo(() => {
    if (!projects) return [];
    return [...projects]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 3);
  }, [projects]);

  const userName = me?.user?.name?.split(' ')[0] ?? 'Usuário';
  const isLoading = !companyId || loadingProjects || loadingClients || loadingMembers;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Header */}
      <Reveal>
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
              Visão geral
            </p>
          </div>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            {getGreeting()}, {userName}.
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Aqui está um resumo do seu escritório.
          </p>
        </header>
      </Reveal>

      {/* Free plan banner */}
      {planInfo && (planInfo.plan === 'free' || planInfo.plan === 'trial') && !planInfo.isAmbassador && (
        <Reveal delay={40}>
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

      {/* Ambassador banner */}
      {ambassadorInfo && (
        <Reveal delay={40}>
          <Link
            href="/painel/configuracoes"
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border px-4 py-3 transition-all hover:shadow-[var(--shadow-sm)]"
            style={{ borderColor: '#c58a1c40', backgroundColor: '#fff7e6' }}
          >
            <span className="text-[18px]">⭐</span>
            <span className="min-w-0 text-[13px] text-[var(--color-text-secondary)]">
              <span className="font-medium text-[var(--color-text-primary)]">Embaixador Prumum</span>
              {' · Cupom: '}
              <span className="font-mono font-semibold" style={{ color: '#c46a4a' }}>{ambassadorInfo.couponCode}</span>
              {' · '}
              {ambassadorInfo.activeReferrals} indicado{ambassadorInfo.activeReferrals !== 1 ? 's' : ''}
              {ambassadorInfo.totalMonthlyCommission > 0 && (
                <> · <span className="font-medium" style={{ color: '#2e7d5b' }}>R$ {ambassadorInfo.totalMonthlyCommission.toFixed(2)}/mês</span></>
              )}
            </span>
            <span className="ml-auto shrink-0 text-[12px] font-medium" style={{ color: '#c58a1c' }}>
              Indicar mais
            </span>
            <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" fill="none" style={{ color: '#c58a1c' }}><path d="M4 2.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </Reveal>
      )}

      {/* Quick Actions */}
      <Reveal delay={70}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
              Ações rápidas
            </p>
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          </div>

          <div className="flex flex-wrap gap-3">
            <QuickAction href="/painel/projetos/novo" label="Novo projeto" icon={<CubeIcon className="h-4 w-4" />} />
            <QuickAction href="/painel/clientes/novo" label="Novo cliente" icon={<PeopleIcon className="h-4 w-4" />} />
            <QuickAction href="/painel/equipe/convites/novo" label="Convidar membro" icon={<PlusIcon className="h-4 w-4" />} />
          </div>
        </div>
      </Reveal>

      {/* Stats Cards */}
      {isLoading ? (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5"
            >
              <div className="h-12 w-12 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-col gap-1.5">
                <div className="h-7 w-12 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-16 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
          <Reveal delay={100}>
            <StatCard
              href="/painel/projetos"
              count={projects?.length ?? 0}
              label="Projetos"
              icon={<CubeIcon className="h-6 w-6" />}
              iconColor="#3b82f6"
              iconBg="#eff8ff"
            />
          </Reveal>
          <Reveal delay={115}>
            <StatCard
              href="/painel/clientes"
              count={clients?.length ?? 0}
              label="Clientes"
              icon={<PeopleIcon className="h-6 w-6" />}
              iconColor="#2e7d5b"
              iconBg="#ecfdf3"
            />
          </Reveal>
          <Reveal delay={130}>
            <StatCard
              href="/painel/equipe"
              count={activeMembers.length}
              label="Membros ativos"
              icon={<UsersIcon className="h-6 w-6" />}
              iconColor="#c58a1c"
              iconBg="#fff7e6"
            />
          </Reveal>
        </div>
      )}

      {/* Próximas reuniões (7 dias) */}
      {upcomingMeetings && upcomingMeetings.length > 0 && (
        <Reveal delay={145}>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                Próximas reuniões
              </p>
              <span
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
                  color: 'var(--color-brand-accent)',
                }}
              >
                {upcomingMeetings.length}
              </span>
              <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {upcomingMeetings.map((m) => {
                const d = new Date(m.scheduled_at);
                const dateLabel = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
                const timeLabel = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const isVisit = m.kind === 'visit';
                return (
                  <Link
                    key={m.id}
                    href={m.project_id ? `/painel/projetos/${m.project_id}/reunioes` : '/painel'}
                    className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                      style={{
                        backgroundColor: isVisit ? '#fdf0ec' : '#eff8ff',
                        color: isVisit ? '#c46a4a' : '#3b82f6',
                      }}
                      aria-hidden="true"
                    >
                      {isVisit ? (
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                          <path d="M3 20h18M5 20V10l7-6 7 6v10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
                          <path d="M10 20v-5h4v5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                          <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M3 10h18M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                        {m.title}
                      </span>
                      <span className="text-[12px] text-[var(--color-text-secondary)]">
                        {dateLabel} · {timeLabel}
                        {m.location ? <> · {m.location}</> : null}
                      </span>
                    </div>
                    <Badge tone="info">{isVisit ? 'Visita' : 'Reunião'}</Badge>
                  </Link>
                );
              })}
            </div>
          </div>
        </Reveal>
      )}

      {/* Kanban de projetos */}
      {companyId && !loadingProjects && projects && projects.length > 0 && (
        <ProjectsKanban
          companyId={companyId}
          projects={projects}
          clients={clients ?? []}
          stages={stages ?? []}
        />
      )}

      {/* Empty state when no projects */}
      {!isLoading && projects && projects.length === 0 && (
        <Reveal delay={160}>
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: '#eff8ff' }}>
              <CubeIcon className="h-6 w-6 text-[#3b82f6]" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
                Nenhum projeto ainda
              </p>
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                Crie seu primeiro projeto para começar.
              </p>
            </div>
            <Link
              href="/painel/projetos/novo"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
            >
              Criar primeiro projeto
            </Link>
          </div>
        </Reveal>
      )}
    </div>
  );
}

/* ── sub-components ──────────────────────────────────────── */

function StatCard({
  href,
  count,
  label,
  icon,
  iconColor,
  iconBg,
}: {
  href: string;
  count: number;
  label: string;
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
}) {
  return (
    <Link href={href} className="group block">
      <div className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 transition-all duration-200 group-hover:-translate-y-px group-hover:border-[var(--color-border-strong)] group-hover:shadow-[var(--shadow-md)]">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
          style={{ backgroundColor: iconBg, color: iconColor }}
        >
          {icon}
        </div>
        <div className="flex flex-col">
          <span className="font-[var(--font-display)] text-[28px] font-semibold leading-tight text-[var(--color-text-primary)]">
            {count}
          </span>
          <span className="text-[13px] text-[var(--color-text-secondary)]">
            {label}
          </span>
        </div>
      </div>
    </Link>
  );
}

function QuickAction({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:border-[var(--color-brand-accent)] hover:text-[var(--color-brand-accent)] hover:shadow-[var(--shadow-md)] sm:h-10 sm:px-4 sm:text-[13px]"
    >
      {icon}
      {label}
    </Link>
  );
}

function FinancialCard({
  label,
  value,
  icon,
  iconColor,
  iconBg,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
        style={{ backgroundColor: iconBg, color: iconColor }}
      >
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="font-[var(--font-display)] text-[20px] font-semibold leading-tight text-[var(--color-text-primary)]">
          {value}
        </span>
        <span className="text-[12px] text-[var(--color-text-secondary)]">
          {label}
        </span>
      </div>
    </div>
  );
}

/* ── Kanban ──────────────────────────────────────────────── */

type KanbanColumnKind = 'preparing' | 'stage' | 'completed';

type KanbanColumn = {
  kind: KanbanColumnKind;
  id: string; // 'preparing' | stage.id | 'completed'
  name: string;
  stageId: string | null; // for stage columns
  accentColor: string;
  accentBg: string;
  projects: ProjectListItem[];
};

function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden="true">
      <path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProjectsKanban({
  companyId,
  projects,
  clients,
  stages,
}: {
  companyId: string;
  projects: ProjectListItem[];
  clients: ClientListItem[];
  stages: StageListItem[];
}) {
  const utils = trpc.useUtils();

  const setCurrentStage = trpc.projects.setCurrentStage.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
    },
  });

  const updateProject = trpc.projects.update.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
    },
  });

  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    clients.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [clients]);

  const sortedStages = useMemo(
    () => [...stages].sort((a, b) => a.sort_order - b.sort_order),
    [stages],
  );

  const [priorityFilter, setPriorityFilter] = useState<string>('');

  const filteredProjects = useMemo(() => {
    if (!priorityFilter) return projects;
    if (priorityFilter === 'high_urgent') {
      return projects.filter((p) => p.priority === 'high' || p.priority === 'urgent');
    }
    return projects.filter((p) => (p.priority ?? 'medium') === priorityFilter);
  }, [projects, priorityFilter]);

  const columns = useMemo<KanbanColumn[]>(() => {
    const preparing: KanbanColumn = {
      kind: 'preparing',
      id: 'preparing',
      name: 'Em preparação',
      stageId: null,
      accentColor: 'var(--color-text-tertiary)',
      accentBg: 'var(--color-bg-surface-subtle)',
      projects: [],
    };

    const stageCols: KanbanColumn[] = sortedStages.map((s) => ({
      kind: 'stage',
      id: s.id,
      name: s.name,
      stageId: s.id,
      accentColor: 'var(--color-brand-accent)',
      accentBg: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
      projects: [],
    }));

    const completed: KanbanColumn = {
      kind: 'completed',
      id: 'completed',
      name: 'Concluído',
      stageId: null,
      accentColor: 'var(--color-success-600)',
      accentBg: 'var(--color-success-100)',
      projects: [],
    };

    for (const p of filteredProjects) {
      if (p.status === 'completed') {
        completed.projects.push(p);
        continue;
      }
      if (p.status === 'draft') {
        preparing.projects.push(p);
        continue;
      }
      if (p.status === 'archived' || p.status === 'paused') {
        // Mantém fora do kanban ativo; entra em preparação para visibilidade mínima.
        preparing.projects.push(p);
        continue;
      }
      // status === 'active'
      const match = p.current_stage_id
        ? stageCols.find((c) => c.stageId === p.current_stage_id)
        : null;
      if (match) {
        match.projects.push(p);
      } else {
        // Sem stage definido: cai em "Em preparação".
        preparing.projects.push(p);
      }
    }

    return [preparing, ...stageCols, completed];
  }, [filteredProjects, sortedStages]);

  const totalCount = filteredProjects.length;
  const isPending = setCurrentStage.isPending || updateProject.isPending;

  function moveProjectTo(project: ProjectListItem, target: (typeof columns)[number]) {
    if (isPending) return;

    if (target.kind === 'preparing') {
      if (project.status === 'draft' && !project.current_stage_id) return;
      updateProject.mutate({ id: project.id, companyId, status: 'draft' });
      setCurrentStage.mutate({ projectId: project.id, companyId, stageId: null });
      return;
    }

    if (target.kind === 'completed') {
      if (project.status === 'completed') return;
      updateProject.mutate({ id: project.id, companyId, status: 'completed' });
      return;
    }

    // stage column
    if (project.current_stage_id === target.stageId && project.status !== 'draft' && project.status !== 'completed') {
      return;
    }
    const targetStage = sortedStages.find((s) => s.id === target.stageId);
    const nextStatus = (targetStage?.project_status_on_enter as ProjectStatus | undefined) ?? 'active';

    setCurrentStage.mutate({
      projectId: project.id,
      companyId,
      stageId: target.stageId,
    });
    if (project.status !== nextStatus) {
      updateProject.mutate({ id: project.id, companyId, status: nextStatus });
    }
  }

  function moveProject(project: ProjectListItem, direction: 'prev' | 'next') {
    const currentIndex = columns.findIndex((col) => {
      if (col.kind === 'completed') return project.status === 'completed';
      if (col.kind === 'preparing') {
        if (project.status === 'completed') return false;
        if (project.status === 'draft') return true;
        if (project.status === 'archived' || project.status === 'paused') return true;
        return !project.current_stage_id || !sortedStages.some((s) => s.id === project.current_stage_id);
      }
      return project.status === 'active' && project.current_stage_id === col.stageId;
    });

    if (currentIndex === -1) return;
    const targetIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= columns.length) return;

    const target = columns[targetIndex];
    if (!target) return;
    moveProjectTo(project, target);
  }

  // Drag and drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  function onCardDragStart(e: React.DragEvent<HTMLDivElement>, projectId: string) {
    setDraggingId(projectId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', projectId);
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

  function onColDrop(e: React.DragEvent<HTMLDivElement>, col: (typeof columns)[number]) {
    e.preventDefault();
    const projectId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverColId(null);
    if (!projectId) return;
    const project = projects.find((p) => p.id === projectId);
    if (!project) return;
    moveProjectTo(project, col);
  }

  return (
    <Reveal delay={150}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
            Projetos
          </p>
          <span
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
            style={{
              backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 14%, transparent)',
              color: 'var(--color-brand-accent)',
            }}
          >
            {totalCount}
          </span>
          <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          <div className="shrink-0" style={{ width: 220 }}>
            <Select
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { value: '', label: 'Todas as prioridades' },
                { value: 'high_urgent', label: 'Alta + urgente' },
                ...PROJECT_PRIORITY_OPTIONS,
              ]}
              placeholder="Prioridade"
            />
          </div>
        </div>

        {/* Board container — fundo diferenciado, como um quadro real */}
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
                  onDrop={(e) => onColDrop(e, col)}
                  className={`flex w-[280px] shrink-0 flex-col overflow-hidden rounded-[var(--radius-lg)] transition-all ${
                    isDragOver
                      ? 'ring-2 ring-offset-2'
                      : ''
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
                  {/* Header colorido com nome + contador */}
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
                      style={{
                        backgroundColor: col.accentColor,
                        color: '#fff',
                      }}
                    >
                      {col.projects.length}
                    </span>
                  </div>

                  {/* Body — área de drop */}
                  <div className="flex min-h-[200px] max-h-[560px] flex-col gap-2 overflow-y-auto p-3">
                    {col.projects.length === 0 && (
                      <div className="flex h-32 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] text-[12px] text-[var(--color-text-tertiary)]">
                        Arraste um projeto aqui
                      </div>
                    )}

                    {col.projects.map((project) => {
                      const badge = STATUS_CONFIG[project.status as ProjectStatus] ?? STATUS_CONFIG.draft;
                      const clientName = clientMap.get(project.client_id);
                      const isDragging = draggingId === project.id;
                      const priority = project.priority ?? 'medium';
                      const priorityBorder = PRIORITY_BORDER_COLORS[priority];
                      const borderColor = priorityBorder ?? col.accentColor;
                      const priorityBorderWidth = priority === 'urgent' || priority === 'high' ? '4px' : '3px';
                      return (
                        <div
                          key={project.id}
                          draggable
                          onDragStart={(e) => onCardDragStart(e, project.id)}
                          onDragEnd={onCardDragEnd}
                          className={`group relative flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)] cursor-grab active:cursor-grabbing ${
                            isDragging ? 'opacity-30 rotate-1' : ''
                          }`}
                          style={{
                            boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                            borderLeft: `${priorityBorderWidth} solid ${borderColor}`,
                          }}
                        >
                          <Link
                            href={`/painel/projetos/${project.id}`}
                            className="flex flex-col gap-1"
                          >
                            <span className="truncate text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
                              {project.name}
                            </span>
                            {clientName && (
                              <span className="truncate text-[12px] text-[var(--color-text-secondary)]">
                                {clientName}
                              </span>
                            )}
                          </Link>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone={badge.tone}>{badge.label}</Badge>
                              {priority !== 'medium' && (
                                <Badge tone={PROJECT_PRIORITY_TONES[priority] ?? 'neutral'}>
                                  {PROJECT_PRIORITY_LABELS[priority] ?? priority}
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5">
                              <Link
                                href={`/painel/projetos/${project.id}`}
                                className="mr-1 text-[11px] font-medium text-[var(--color-text-tertiary)] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[var(--color-brand-accent)]"
                              >
                                abrir
                              </Link>
                              {!isFirst && (
                                <button
                                  type="button"
                                  onClick={() => moveProject(project, 'prev')}
                                  disabled={isPending}
                                  title="Mover para coluna anterior"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
                                >
                                  <ArrowLeftIcon className="h-3 w-3" />
                                </button>
                              )}
                              {!isLast && (
                                <button
                                  type="button"
                                  onClick={() => moveProject(project, 'next')}
                                  disabled={isPending}
                                  title="Mover para próxima coluna"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
                                >
                                  <ArrowRightIcon className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
