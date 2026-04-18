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

export default function AdminDashboard() {
  const { data: stats, isLoading: loadingStats } = trpc.admin.stats.useQuery();
  const { data: recent, isLoading: loadingRecent } = trpc.admin.recentCompanies.useQuery();

  const recentCompanies = (recent ?? []) as unknown as RecentCompany[];

  return (
    <div className="flex flex-col gap-8">
      <header>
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
          <StatCard label="Total empresas" value={stats.total} color="#3b82f6" bg="#eff8ff" />
          <StatCard label="Empresas ativas" value={stats.active} color="#2e7d5b" bg="#ecfdf3" />
          <StatCard label="Embaixadores" value={stats.ambassadors} color="#c58a1c" bg="#fff7e6" />
          <StatCard label="Churn rate" value={`${stats.churnRate}%`} color="#b54747" bg="#fef3f2" />
        </div>
      )}

      {/* Extra stats row */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Assinaturas ativas" value={stats.activeSubscriptions} color="#c46a4a" bg="#fdf0ec" />
          <StatCard label="Cancelamentos" value={stats.cancelled} color="#667085" bg="#f7f6f2" />
        </div>
      )}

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
                    <span className="text-[12px] text-[var(--color-text-tertiary)]">{formatDate(company.created_at)}</span>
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

function StatCard({ label, value, color, bg }: { label: string; value: number | string; color: string; bg: string }) {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)]" style={{ backgroundColor: bg, color }}>
        <span className="text-[18px] font-bold">{typeof value === 'number' ? value : ''}</span>
      </div>
      <div className="flex flex-col">
        <span className="font-[var(--font-display)] text-[24px] font-semibold text-[var(--color-text-primary)]">{value}</span>
        <span className="text-[12px] text-[var(--color-text-secondary)]">{label}</span>
      </div>
    </div>
  );
}
