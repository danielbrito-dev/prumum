'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge } from '@prumum/ui';
import { Button } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const contentTypeLabel: Record<string, string> = {
  file: 'Arquivo',
  image: 'Imagem',
  pdf: 'PDF',
  spreadsheet: 'Planilha',
  link: 'Link',
  rich_text: 'Texto',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function EntregasPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const deliveriesQuery = trpc.portalDeliveries.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const isLoading = companiesQuery.isLoading || (!!companyId && deliveriesQuery.isLoading);
  const deliveries = deliveriesQuery.data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
          <li>
            <Link
              href="/painel/projetos"
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              Projetos
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/painel/projetos/${id}`}
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              {id.slice(0, 8)}…
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-text-secondary)]">Entregas</li>
        </ol>
      </nav>

      {/* Page header */}
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
            Entregas do projeto
          </h1>
          <p className="text-[var(--color-text-secondary)]">
            Materiais e documentos organizados por categoria. Defina a visibilidade de cada item.
          </p>
        </div>
        <Link href={`/painel/projetos/${id}/portal/entregas/nova`}>
          <Button>Nova entrega</Button>
        </Link>
      </header>

      {/* List */}
      {isLoading ? (
        <div className="flex flex-col gap-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-t border-[var(--color-border-subtle)] py-4"
            >
              <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-5 w-20 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      ) : deliveries.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <p className="text-[var(--color-text-secondary)]">Nenhuma entrega cadastrada ainda.</p>
          <Link href={`/painel/projetos/${id}/portal/entregas/nova`}>
            <Button variant="ghost">Adicionar primeira entrega</Button>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col">
          {deliveries.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 border-t border-[var(--color-border-subtle)] py-4 first:border-t-0"
            >
              {/* Title */}
              <span className="flex-1 text-[15px] font-medium text-[var(--color-text-primary)] truncate">
                {item.title}
              </span>

              {/* Category badge */}
              {item.category && (
                <Badge tone="neutral">{item.category}</Badge>
              )}

              {/* Content type badge */}
              <Badge tone="neutral">
                {contentTypeLabel[item.content_type] ?? item.content_type}
              </Badge>

              {/* Visibility badge */}
              <Badge tone={item.visibility === 'client' ? 'success' : 'neutral'}>
                {item.visibility === 'client' ? 'cliente' : 'interno'}
              </Badge>

              {/* Date */}
              <span className="text-[13px] text-[var(--color-text-tertiary)] whitespace-nowrap">
                {formatDate(item.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
