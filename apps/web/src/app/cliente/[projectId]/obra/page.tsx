'use client';

import { useParams } from 'next/navigation';

export default function ClienteObraPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
        Manual de obra
      </p>
      <h1 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Sobre a obra
      </h1>
      <p className="mt-3 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
        Orientações para entender o processo, as etapas e o andamento da sua obra.
      </p>
      <div className="mt-8 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-8 py-12 text-center">
        <p className="text-[14px] text-[var(--color-text-tertiary)]">
          O manual de obra ainda não foi publicado.
        </p>
      </div>
    </div>
  );
}
