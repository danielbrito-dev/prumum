'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import { cn } from './cn';

export interface ComboboxOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Combobox com busca por digitação.
 *
 * O usuário digita e a lista filtra em tempo real. Ao selecionar, o campo
 * mostra o label e guarda o value. Sem dependência externa — puro React.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  {
    options,
    value,
    onChange,
    placeholder = 'Buscar…',
    emptyMessage = 'Nenhum resultado.',
    disabled,
    id,
    className,
  },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Sync o display text com a seleção atual
  const selectedOption = options.find((o) => o.value === value);

  const filtered = search.trim()
    ? options.filter((o) =>
        o.label.toLowerCase().includes(search.toLowerCase()),
      )
    : options;

  // Reset highlight quando filtro muda
  useEffect(() => {
    setHighlightIndex(0);
  }, [search]);

  // Fechar ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        // Restore display text se nenhuma seleção nova foi feita
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Scroll o item highlight pra view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.children[highlightIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex, open]);

  function handleSelect(optionValue: string) {
    onChange(optionValue);
    setSearch('');
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightIndex((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filtered[highlightIndex]) {
          handleSelect(filtered[highlightIndex].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        setSearch('');
        break;
    }
  }

  const displayText = open ? search : (selectedOption?.label ?? '');

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={id ? `${id}-listbox` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={selectedOption ? selectedOption.label : placeholder}
          value={displayText}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setSearch('');
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)]',
            'bg-[var(--color-bg-surface)] px-4 pr-9 text-[14.5px] text-[var(--color-text-primary)]',
            'placeholder:text-[var(--color-text-tertiary)]',
            'focus:border-[var(--color-border-focus)] focus:outline-none',
            'disabled:bg-[var(--color-bg-disabled)] disabled:text-[var(--color-text-tertiary)]',
            'transition-colors duration-[var(--duration-fast)]',
          )}
        />
        {/* Chevron */}
        <svg
          viewBox="0 0 12 12"
          className={cn(
            'pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--color-text-tertiary)] transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        >
          <path
            d="M3 4.5l3 3 3-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={id ? `${id}-listbox` : undefined}
          role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] py-1 shadow-[var(--shadow-md)]"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-3 text-[13.5px] text-[var(--color-text-tertiary)]">
              {emptyMessage}
            </li>
          ) : (
            filtered.map((option, i) => {
              const isHighlighted = i === highlightIndex;
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault(); // previne blur antes do click
                    handleSelect(option.value);
                  }}
                  onMouseEnter={() => setHighlightIndex(i)}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 px-4 py-2.5 text-[14px] transition-colors',
                    isHighlighted && 'bg-[var(--color-bg-surface-subtle)]',
                    isSelected && 'font-medium text-[var(--color-text-primary)]',
                    !isSelected && 'text-[var(--color-text-secondary)]',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className={cn(
                      'truncate',
                      isSelected ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-primary)]',
                    )}>
                      {option.label}
                    </p>
                    {option.sublabel && (
                      <p className="truncate text-[12px] text-[var(--color-text-tertiary)]">
                        {option.sublabel}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-brand-primary)]" fill="none">
                      <path
                        d="M2 6l2.5 2.5L10 3"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
});
