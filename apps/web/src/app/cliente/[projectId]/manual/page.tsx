'use client';

import { useParams } from 'next/navigation';

export default function ClienteManualPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
        Manual do cliente
      </p>
      <h1 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Manual do cliente
      </h1>
      <p className="mt-3 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
        Orientações sobre como acessar materiais, navegar pelo portal e interagir com o escritório ao longo do projeto.
      </p>
      <div className="mt-8 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-8 py-12 text-center">
        <p className="text-[14px] text-[var(--color-text-tertiary)]">
          O manual do cliente ainda não foi publicado.
        </p>
      </div>
    </div>
  );
}
