'use client';

import { useEffect } from 'react';
import { Button } from '@prumum/ui';

type ConfirmTone = 'default' | 'destructive';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const destructive = tone === 'destructive';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative z-10 w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start gap-3">
          {destructive && (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
              style={{ backgroundColor: 'var(--color-error-100)', color: 'var(--color-error-600)' }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
                <path
                  d="M5 6h10M8 6V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2M6 6l1 10h6l1-10"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
          <div className="flex-1">
            <h2 id="confirm-title" className="text-[16px] font-semibold text-[var(--color-text-primary)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{description}</p>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            onClick={onConfirm}
            disabled={loading}
            style={
              destructive
                ? { backgroundColor: 'var(--color-error-600)', color: '#fff' }
                : undefined
            }
          >
            {loading ? 'Processando…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
