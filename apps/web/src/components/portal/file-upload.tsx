'use client';

export function FileUpload({ onUploaded }: { onUploaded?: (path: string) => void }) {
  return (
    <div className="flex items-center justify-center rounded-[var(--radius-md)] border-2 border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-6 py-10 text-center transition-colors hover:border-[var(--color-border-strong)]">
      <div>
        <p className="text-[14px] font-medium text-[var(--color-text-secondary)]">
          Upload de arquivos em breve
        </p>
        <p className="mt-1 text-[12.5px] text-[var(--color-text-tertiary)]">
          Por enquanto, use links externos para compartilhar materiais.
        </p>
      </div>
    </div>
  );
}
