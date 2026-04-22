'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { DeliveryEditor } from '@/components/portal/delivery-editor';

export default function EditarEntregaPage() {
  const { id: projectId, itemId } = useParams<{ id: string; itemId: string }>();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: deliveries, isLoading } = trpc.portalDeliveries.list.useQuery(
    { projectId, companyId: companyId!, sectionType: 'deliveries' },
    { enabled: Boolean(companyId) },
  );

  const item = deliveries?.find((d) => d.id === itemId);

  if (isLoading || !item || !companyId) {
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
        <Link href={`/painel/projetos/${projectId}/portal/entregas`} className="hover:text-[var(--color-text-primary)]">Materiais</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar material
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
        {item.title}
      </p>

      <div className="mt-8">
        <DeliveryEditor
          companyId={companyId}
          projectId={projectId}
          itemId={itemId}
          initialData={{
            title: item.title,
            description: item.description ?? '',
            category: item.category ?? '',
            contentType: item.content_type as 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text',
            visibility: item.visibility as 'internal' | 'client',
            stageId: item.stage_id ?? null,
            serviceId: item.service_id ?? null,
          }}
        />
      </div>
    </div>
  );
}
