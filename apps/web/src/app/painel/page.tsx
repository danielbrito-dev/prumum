'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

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

  const { data: financialSummary, isLoading: loadingFinancial } = trpc.contractInstallments.summary.useQuery(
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
          <Reveal delay={40}>
            <StatCard
              href="/painel/projetos"
              count={projects?.length ?? 0}
              label="Projetos"
              icon={<CubeIcon className="h-6 w-6" />}
              iconColor="#3b82f6"
              iconBg="#eff8ff"
            />
          </Reveal>
          <Reveal delay={70}>
            <StatCard
              href="/painel/clientes"
              count={clients?.length ?? 0}
              label="Clientes"
              icon={<PeopleIcon className="h-6 w-6" />}
              iconColor="#2e7d5b"
              iconBg="#ecfdf3"
            />
          </Reveal>
          <Reveal delay={100}>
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

      {/* Financial Summary */}
      {!loadingFinancial && financialSummary && (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
          <Reveal delay={115}>
            <FinancialCard
              label="A receber"
              value={formatCurrency(financialSummary.pendingTotal)}
              icon={<WalletIcon className="h-5 w-5" />}
              iconColor="#3b82f6"
              iconBg="#eff8ff"
            />
          </Reveal>
          <Reveal delay={130}>
            <FinancialCard
              label="Vencido"
              value={formatCurrency(financialSummary.overdueTotal)}
              icon={<AlertCircleIcon className="h-5 w-5" />}
              iconColor="#b54747"
              iconBg="#fef3f2"
            />
          </Reveal>
          <Reveal delay={145}>
            <FinancialCard
              label="Recebido este mes"
              value={formatCurrency(financialSummary.receivedThisMonth)}
              icon={<CheckCircleIcon className="h-5 w-5" />}
              iconColor="#2e7d5b"
              iconBg="#ecfdf3"
            />
          </Reveal>
        </div>
      )}

      {/* Free plan banner */}
      {planInfo && (planInfo.plan === 'free' || planInfo.plan === 'trial') && !planInfo.isAmbassador && (
        <Reveal delay={115}>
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
        <Reveal delay={115}>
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
      <Reveal delay={130}>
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

      {/* Recent Projects */}
      {!isLoading && recentProjects.length > 0 && (
        <Reveal delay={160}>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
                Projetos recentes
              </p>
              <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            </div>

            <div role="list" className="flex flex-col gap-2">
              {recentProjects.map((project) => {
                const badge = STATUS_CONFIG[project.status as ProjectStatus] ?? STATUS_CONFIG.draft;
                const clientName = clientMap.get(project.client_id) ?? '—';
                return (
                  <Link
                    key={project.id}
                    href={`/painel/projetos/${project.id}`}
                    role="listitem"
                    className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="min-w-0 truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                        {project.name}
                      </span>
                      <span className="truncate text-[13px] text-[var(--color-text-secondary)]">
                        {clientName}
                        {project.due_at ? ` · Prazo: ${formatDate(project.due_at)}` : ''}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <ArrowRightIcon className="h-3 w-3 text-[var(--color-text-tertiary)]" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {projects && projects.length > 3 && (
              <Link
                href="/painel/projetos"
                className="group inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
              >
                Ver todos os projetos
                <ArrowRightIcon className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </Reveal>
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
