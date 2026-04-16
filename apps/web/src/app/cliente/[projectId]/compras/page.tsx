'use client';

import { useParams } from 'next/navigation';

export default function ClienteComprasPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
        Lista de compras
      </p>
      <h1 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Lista de compras
      </h1>
      <p className="mt-3 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
        Listas de materiais, fornecedores e especificações — metais, louças, móveis, iluminação e outros itens.
      </p>
      <div className="mt-8 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-8 py-12 text-center">
        <p className="text-[14px] text-[var(--color-text-tertiary)]">
          Nenhuma lista de compras disponível por enquanto.
        </p>
      </div>
    </div>
  );
}
