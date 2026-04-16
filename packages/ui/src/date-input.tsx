'use client';

import { forwardRef, useState, useEffect } from 'react';
import { cn } from './cn';

export interface DateInputProps {
  value: string; // ISO format: YYYY-MM-DD
  onChange: (iso: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  required?: boolean;
}

/**
 * Input de data com máscara brasileira (dd/mm/aaaa).
 * Armazena e expõe valor em ISO (YYYY-MM-DD) mas exibe em PT-BR.
 */
export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(function DateInput(
  { value, onChange, placeholder = 'dd/mm/aaaa', disabled, id, className, required },
  ref,
) {
  const [display, setDisplay] = useState(() => isoToBr(value));

  // Sync display quando value muda externamente
  useEffect(() => {
    const formatted = isoToBr(value);
    if (formatted !== display && value) {
      setDisplay(formatted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function handleChange(raw: string) {
    const masked = maskDate(raw);
    setDisplay(masked);

    // Se completou dd/mm/aaaa (10 chars), converte pra ISO
    const clean = masked.replace(/\D/g, '');
    if (clean.length === 8) {
      const day = clean.slice(0, 2);
      const month = clean.slice(2, 4);
      const year = clean.slice(4, 8);
      const d = parseInt(day, 10);
      const m = parseInt(month, 10);
      const y = parseInt(year, 10);

      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2100) {
        onChange(`${year}-${month}-${day}`);
      }
    } else if (clean.length === 0) {
      onChange('');
    }
  }

  return (
    <input
      ref={ref}
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      disabled={disabled}
      required={required}
      value={display}
      onChange={(e) => handleChange(e.target.value)}
      maxLength={10}
      className={cn(
        'flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)]',
        'bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)]',
        'placeholder:text-[var(--color-text-tertiary)]',
        'focus:border-[var(--color-border-focus)] focus:outline-none',
        'disabled:bg-[var(--color-bg-disabled)] disabled:text-[var(--color-text-tertiary)]',
        'transition-colors duration-[var(--duration-fast)]',
        className,
      )}
    />
  );
});

function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function isoToBr(iso: string): string {
  if (!iso || !iso.includes('-')) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}
