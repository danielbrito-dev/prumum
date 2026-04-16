'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { JournalForm } from './journal-form';

export default function DiarioPage() {
  const { id } = useParams<{ id: string }>();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;
  const utils = trpc.useUtils();

  const { data: entries, isLoading } = trpc.portalJournal.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  if (!companyId) {
    return <p className="text-[var(--color-text-secondary)]">Carregando…</p>;
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
        <span>/</span>
        <span className="text-[var(--color-text-primary)]">Diário</span>
      </div>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Diário de projeto
      </h1>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Registre decisões, alinhamentos e observações importantes do projeto.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-[16px]">Novo registro</CardTitle>
        </CardHeader>
        <CardContent>
          <JournalForm
            companyId={companyId}
            projectId={id}
            onCreated={() => utils.portalJournal.list.invalidate()}
          />
        </CardContent>
      </Card>

      <div className="mt-10">
        <p className="technical-label">Registros</p>
        {isLoading ? (
          <div className="mt-4 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            ))}
          </div>
        ) : entries && entries.length === 0 ? (
          <p className="mt-4 text-[14px] text-[var(--color-text-tertiary)]">
            Nenhum registro no diário ainda. Use o formulário acima para começar.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
            {entries?.map((entry) => (
              <div key={entry.id} className="py-4">
                <div className="flex items-center gap-3">
                  <span className="technical-number text-[12px] text-[var(--color-text-tertiary)]">
                    {new Date(entry.entry_date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <Badge tone={entry.visibility === 'client' ? 'success' : 'neutral'}>
                    {entry.visibility === 'client' ? 'cliente' : 'interno'}
                  </Badge>
                </div>
                <p className="mt-1 text-[15px] font-medium text-[var(--color-text-primary)]">
                  {entry.title}
                </p>
                {entry.content && (
                  <p className="mt-1 line-clamp-3 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                    {entry.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
