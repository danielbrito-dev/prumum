'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { ClientCreateForm } from './client-create-form';

export default function NovoClientePage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb + Voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
              <li>
                <Link
                  href="/painel/clientes"
                  className="transition-colors hover:text-[var(--color-text-primary)]"
                >
                  Clientes
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-[var(--color-text-secondary)]">Novo</li>
            </ol>
          </nav>
          <Link
            href="/painel/clientes"
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      {/* Page header */}
      <Reveal delay={40}>
        <header className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3 mb-1">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          </div>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Cadastrar cliente
          </h1>
          <p className="text-[var(--color-text-secondary)]">
            Preencha os dados básicos. E-mail e telefone são opcionais e podem ser adicionados depois.
          </p>
        </header>
      </Reveal>

      {/* Form area */}
      <div className="max-w-[520px]">
        {companiesQuery.isLoading && (
          <div className="flex flex-col gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <div className="h-4 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            ))}
          </div>
        )}

        {!companiesQuery.isLoading && !companyId && (
          <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span>Nenhuma empresa encontrada. Certifique-se de ter completado o onboarding.</span>
          </div>
        )}

        {!companiesQuery.isLoading && companyId && (
          <ClientCreateForm companyId={companyId} />
        )}
      </div>
    </div>
  );
}
