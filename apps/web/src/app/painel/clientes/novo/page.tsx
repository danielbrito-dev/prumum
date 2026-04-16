'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { ClientCreateForm } from './client-create-form';

export default function NovoClientePage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb */}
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

      {/* Page header */}
      <header className="flex flex-col gap-1.5">
        <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
          Cadastrar cliente
        </h1>
        <p className="text-[var(--color-text-secondary)]">
          Preencha os dados básicos. E-mail e telefone são opcionais e podem ser adicionados depois.
        </p>
      </header>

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
          <p className="text-[13px] text-[var(--color-text-error)]">
            Nenhuma empresa encontrada. Certifique-se de ter completado o onboarding.
          </p>
        )}

        {!companiesQuery.isLoading && companyId && (
          <ClientCreateForm companyId={companyId} />
        )}
      </div>
    </div>
  );
}
