'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { JournalEditor } from '@/components/portal/journal-editor';

export default function EditarRegistroPage() {
  const { id: projectId, entryId } = useParams<{ id: string; entryId: string }>();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: entries, isLoading } = trpc.portalJournal.list.useQuery(
    { projectId, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const entry = entries?.find((e) => e.id === entryId);

  if (isLoading || !entry || !companyId) {
    return (
      <div className="mx-auto max-w-[640px]">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}`} className="hover:text-[var(--color-text-primary)]">{projectId.slice(0, 8)}</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}/portal/diario`} className="hover:text-[var(--color-text-primary)]">Diário</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar registro
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
        {entry.title}
      </p>

      <div className="mt-8">
        <JournalEditor
          companyId={companyId}
          projectId={projectId}
          itemId={entryId}
          initialData={{
            title: entry.title,
            content: entry.content ?? '',
            entryDate: entry.entry_date,
            visibility: entry.visibility as 'internal' | 'client',
          }}
        />
      </div>
    </div>
  );
}
