'use client';

import { Button } from '@prumum/ui';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  const confirmVariant = tone === 'danger' ? 'primary' : 'primary';
  const iconColor = tone === 'danger' ? 'var(--color-error-500)' : 'var(--color-warning-500)';
  const iconBg = tone === 'danger' ? 'var(--color-error-100)' : 'var(--color-warning-100)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-[400px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
        style={{ animation: 'prumum-fade-up 150ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        {/* Icon */}
        <div
          className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: iconBg }}
        >
          {tone === 'danger' ? (
            <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" style={{ color: iconColor }}>
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
              <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" style={{ color: iconColor }}>
              <path d="M8 1.5L1 14h14L8 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M8 6.5v3M8 11.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          )}
        </div>

        <h3
          id="confirm-modal-title"
          className="text-center font-[var(--font-display)] text-[16px] font-semibold text-[var(--color-text-primary)]"
        >
          {title}
        </h3>
        <p className="mt-2 text-center text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>

        <div className="mt-6 flex gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={loading} className="flex-1">
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} size="sm" onClick={onConfirm} disabled={loading} className="flex-1">
            {loading ? 'Processando...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
