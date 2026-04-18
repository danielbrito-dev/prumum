'use client';

import Link from 'next/link';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

type RecentCompany = {
  id: string;
  name: string;
  status: string;
  plan: string;
  is_ambassador: boolean;
  created_at: string;
};

const STATUS_BADGE: Record<string, { tone: 'success' | 'warning' | 'neutral' | 'error' | 'info'; label: string }> = {
  trial: { tone: 'neutral', label: 'Trial' },
  active: { tone: 'success', label: 'Ativo' },
  inactive: { tone: 'neutral', label: 'Inativo' },
  suspended: { tone: 'warning', label: 'Suspenso' },
  cancelled: { tone: 'error', label: 'Cancelado' },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ── Ícones para os stat cards ────────────────────── */

function BuildingIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <path d="M3 17V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 9h2a2 2 0 0 1 2 2v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 17h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="6" y="6" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="6" y="11" width="2" height="2" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7 10l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <path d="M10 2l2.5 5 5.5.8-4 3.9 1 5.3-5-2.6-5 2.6 1-5.3-4-3.9 5.5-.8L10 2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function TrendDownIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <path d="M3 5l4.5 4.5L11 6l6 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 14h3v-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CreditCardIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 8h16" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 12h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function XCircleIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7.5 7.5l5 5M12.5 7.5l-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function AdminDashboard() {
  const { data: stats, isLoading: loadingStats } = trpc.admin.stats.useQuery();
  const { data: recent, isLoading: loadingRecent } = trpc.admin.recentCompanies.useQuery();

  const recentCompanies = (recent ?? []) as unknown as RecentCompany[];

  return (
    <div className="flex flex-col gap-8">
      <header>
        {/* Eyebrow accent */}
        <div className="mb-3 h-[3px] w-8 rounded-full bg-[var(--color-brand-accent)]" />
        <h1 className="font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Dashboard
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
          Visão geral da plataforma Prumum.
        </p>
      </header>

      {/* Stats */}
      {loadingStats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]" />
          ))}
        </div>
      ) : stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total empresas" value={stats.total} color="#3b82f6" bg="#eff8ff" icon={<BuildingIcon />} />
          <StatCard label="Empresas ativas" value={stats.active} color="#2e7d5b" bg="#ecfdf3" icon={<CheckCircleIcon />} />
          <StatCard label="Embaixadores" value={stats.ambassadors} color="#c58a1c" bg="#fff7e6" icon={<StarIcon />} />
          <StatCard label="Churn rate" value={`${stats.churnRate}%`} color="#b54747" bg="#fef3f2" icon={<TrendDownIcon />} />
        </div>
      )}

      {/* Extra stats row */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Assinaturas ativas" value={stats.activeSubscriptions} color="#c46a4a" bg="#fdf0ec" icon={<CreditCardIcon />} />
          <StatCard label="Cancelamentos" value={stats.cancelled} color="#667085" bg="#f7f6f2" icon={<XCircleIcon />} />
        </div>
      )}

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/empresas"
          className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] hover:shadow-[var(--shadow-sm)]"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
            <path d="M2 13V4a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 10 4v9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 7h1.5A1.5 1.5 0 0 1 13 8.5V13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M1 13h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          Ver empresas
        </Link>
      </div>

      {/* Recent companies */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">Empresas recentes</h2>
          <Link href="/empresas" className="text-[13px] font-medium text-[var(--color-brand-accent)] hover:underline">
            Ver todas
          </Link>
        </div>

        {loadingRecent ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentCompanies.map((company) => {
              const badge = STATUS_BADGE[company.status] ?? STATUS_BADGE.trial!;
              return (
                <Link
                  key={company.id}
                  href={`/empresas/${company.id}`}
                  className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{company.name}</span>
                    {company.is_ambassador && (
                      <span className="rounded-[var(--radius-full)] bg-[var(--color-warning-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-warning-700)]">
                        Embaixador
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                    <span className="hidden text-[12px] text-[var(--color-text-tertiary)] sm:inline">{formatDate(company.created_at)}</span>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
  bg,
  icon,
}: {
  label: string;
  value: number | string;
  color: string;
  bg: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
        style={{ backgroundColor: bg, color }}
      >
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="font-[var(--font-display)] text-[24px] font-semibold text-[var(--color-text-primary)]">{value}</span>
        <span className="text-[12px] text-[var(--color-text-secondary)]">{label}</span>
      </div>
    </div>
  );
}
