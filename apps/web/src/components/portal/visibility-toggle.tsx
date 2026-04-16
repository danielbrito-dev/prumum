'use client';

type Visibility = 'internal' | 'client';

interface VisibilityToggleProps {
  value: Visibility;
  onChange: (v: Visibility) => void;
}

export function VisibilityToggle({ value, onChange }: VisibilityToggleProps) {
  return (
    <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border-default)] overflow-hidden">
      <button
        type="button"
        onClick={() => onChange('internal')}
        className={[
          'px-3 py-1.5 text-[13px] font-medium transition-colors duration-150',
          value === 'internal'
            ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
            : 'bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-subtle)]',
        ].join(' ')}
      >
        Interno
      </button>
      <button
        type="button"
        onClick={() => onChange('client')}
        className={[
          'px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 border-l border-[var(--color-border-default)]',
          value === 'client'
            ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
            : 'bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-subtle)]',
        ].join(' ')}
      >
        Visível p/ cliente
      </button>
    </div>
  );
}
