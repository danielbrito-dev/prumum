'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { JournalEditor } from '@/components/portal/journal-editor';

export default function NovoRegistroPage() {
  const { id } = useParams<{ id: string }>();
  const { data: companies, isLoading } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  return (
    <div className="mx-auto max-w-[640px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${id}/portal/diario`} className="hover:text-[var(--color-text-primary)]">Diário</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Novo</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Novo registro
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
        Registre uma decisão, alinhamento ou observação do projeto.
      </p>

      <div className="mt-8">
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            ))}
          </div>
        )}
        {!isLoading && !companyId && (
          <p className="text-[13px] text-[var(--color-text-error)]">Nenhuma empresa encontrada.</p>
        )}
        {!isLoading && companyId && (
          <JournalEditor companyId={companyId} projectId={id} itemId={null} />
        )}
      </div>
    </div>
  );
}
