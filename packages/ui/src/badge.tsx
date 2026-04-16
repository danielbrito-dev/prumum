import { type HTMLAttributes } from 'react';
import { cn } from './cn';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'error' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]',
  brand: 'bg-[var(--color-bg-brand)] text-[var(--color-text-inverse)]',
  success: 'bg-[var(--color-success-100)] text-[var(--color-success-700)]',
  warning: 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]',
  error: 'bg-[var(--color-error-100)] text-[var(--color-error-700)]',
  info: 'bg-[var(--color-info-100)] text-[var(--color-info-700)]',
};

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-full)] px-2.5 py-0.5',
        'text-xs font-medium',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
