'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Reveal } from '@/components/site/reveal';
import { trpc } from '@/lib/trpc/client';

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-2-2H5a2 2 0 0 0-2 2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" fill="currentColor" />
    </svg>
  );
}

function AlertCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7v6M12 16v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 12l3 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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

export default function FinanceiroPage() {
  const router = useRouter();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: me } = trpc.auth.me.useQuery();
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const role = myMembership?.role;
  const canAccess = role === 'owner' || role === 'admin';

  useEffect(() => {
    if (me && !canAccess) {
      router.push('/painel');
    }
  }, [me, canAccess, router]);

  const { data: summary, isLoading } = trpc.contractInstallments.summary.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canAccess },
  );

  if (!companyId || !me) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
        <div className="h-8 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
        <p className="text-[15px] text-[var(--color-text-secondary)]">
          Apenas proprietários e administradores têm acesso ao módulo financeiro.
        </p>
        <Link href="/painel" className="text-[13px] font-medium text-[var(--color-brand-primary)] hover:underline">
          Voltar para o painel
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      <Reveal>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Financeiro</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Painel financeiro
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Visão geral das parcelas dos contratos, contas a receber e pagar.
          </p>
        </header>
      </Reveal>

      {/* Cards resumo */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Reveal delay={40}>
          <FinancialCard
            label="A receber"
            value={isLoading ? '…' : formatCurrency(summary?.pendingTotal ?? 0)}
            icon={<WalletIcon className="h-5 w-5" />}
            iconColor="var(--color-chip-info-fg)"
            iconBg="var(--color-chip-info-bg)"
          />
        </Reveal>
        <Reveal delay={55}>
          <FinancialCard
            label="Vencido"
            value={isLoading ? '…' : formatCurrency(summary?.overdueTotal ?? 0)}
            icon={<AlertCircleIcon className="h-5 w-5" />}
            iconColor="var(--color-chip-error-fg)"
            iconBg="var(--color-chip-error-bg)"
          />
        </Reveal>
        <Reveal delay={70}>
          <FinancialCard
            label="Recebido este mês"
            value={isLoading ? '…' : formatCurrency(summary?.receivedThisMonth ?? 0)}
            icon={<CheckCircleIcon className="h-5 w-5" />}
            iconColor="var(--color-chip-success-fg)"
            iconBg="var(--color-chip-success-bg)"
          />
        </Reveal>
      </div>

      {/* Atalhos */}
      <Reveal delay={100}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
              Acessos
            </p>
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            <Link href="/painel/financeiro/contas-a-receber">
              <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                  style={{ backgroundColor: 'var(--color-chip-success-bg)', color: 'var(--color-chip-success-fg)' }}
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                    <path d="M4 8h16v12H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M4 8V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M9 12h6M9 15h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                  Contas a receber
                </h3>
                <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                  Parcelas de contratos, pagamentos e vencimentos
                </p>
              </div>
            </Link>

            <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)]" style={{ backgroundColor: 'var(--color-chip-error-bg)', color: 'var(--color-chip-error-fg)' }}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                  <path d="M4 4h16v16H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-tertiary)]">
                Contas a pagar
              </h3>
              <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-tertiary)]">
                Em breve — despesas do escritório
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
