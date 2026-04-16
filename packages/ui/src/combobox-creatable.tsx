'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import { cn } from './cn';

export interface ComboboxCreatableProps {
  /** Opções sugeridas (valores existentes). */
  suggestions: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  createLabel?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Combobox que permite selecionar uma opção existente OU criar uma nova.
 * Estilo Jira: digita → filtra sugestões → seleciona ou cria.
 *
 * Diferente do Combobox padrão: aqui o value IS the label (string livre),
 * não um uuid. Ideal pra tags/categorias.
 */
export const ComboboxCreatable = forwardRef<HTMLInputElement, ComboboxCreatableProps>(
  function ComboboxCreatable(
    {
      suggestions,
      value,
      onChange,
      placeholder = 'Digitar ou selecionar…',
      emptyMessage = 'Nenhuma sugestão.',
      createLabel = 'Criar',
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

    const query = (open ? search : '').toLowerCase();

    const filtered = query
      ? suggestions.filter((s) => s.toLowerCase().includes(query))
      : suggestions;

    // Se o search não está na lista, mostrar opção "Criar X"
    const showCreate =
      search.trim().length > 0 &&
      !suggestions.some((s) => s.toLowerCase() === search.trim().toLowerCase());

    const totalItems = filtered.length + (showCreate ? 1 : 0);

    useEffect(() => {
      setHighlightIndex(0);
    }, [search]);

    useEffect(() => {
      function handleClickOutside(e: MouseEvent) {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setOpen(false);
          if (!search.trim()) setSearch('');
        }
      }
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [search]);

    useEffect(() => {
      if (!open || !listRef.current) return;
      const item = listRef.current.children[highlightIndex] as HTMLElement | undefined;
      item?.scrollIntoView({ block: 'nearest' });
    }, [highlightIndex, open]);

    function handleSelect(val: string) {
      onChange(val);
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
          setHighlightIndex((i) => Math.min(i + 1, totalItems - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setHighlightIndex((i) => Math.max(i - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (showCreate && highlightIndex === filtered.length) {
            handleSelect(search.trim().toUpperCase());
          } else if (filtered[highlightIndex]) {
            handleSelect(filtered[highlightIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setOpen(false);
          setSearch('');
          break;
      }
    }

    const displayText = open ? search : value;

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
            autoComplete="off"
            disabled={disabled}
            placeholder={value || placeholder}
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

        {open && totalItems > 0 && (
          <ul
            ref={listRef}
            role="listbox"
            className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] py-1 shadow-[var(--shadow-md)]"
          >
            {filtered.map((item, i) => {
              const isHighlighted = i === highlightIndex;
              const isSelected = item === value;
              return (
                <li
                  key={item}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  onMouseEnter={() => setHighlightIndex(i)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between px-4 py-2.5 text-[14px] transition-colors',
                    isHighlighted && 'bg-[var(--color-bg-surface-subtle)]',
                    isSelected
                      ? 'font-medium text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)]',
                  )}
                >
                  <span className="truncate">{item}</span>
                  {isSelected && (
                    <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-brand-primary)]" fill="none">
                      <path d="M2 6l2.5 2.5L10 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              );
            })}

            {showCreate && (
              <li
                role="option"
                aria-selected={false}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(search.trim().toUpperCase());
                }}
                onMouseEnter={() => setHighlightIndex(filtered.length)}
                className={cn(
                  'flex cursor-pointer items-center gap-2 border-t border-[var(--color-border-default)] px-4 py-2.5 text-[14px] transition-colors',
                  highlightIndex === filtered.length && 'bg-[var(--color-bg-surface-subtle)]',
                )}
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-brand-accent)]" fill="none">
                  <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span className="text-[var(--color-text-secondary)]">
                  {createLabel}{' '}
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {search.trim().toUpperCase()}
                  </span>
                </span>
              </li>
            )}
          </ul>
        )}

        {open && totalItems === 0 && (
          <div className="absolute z-50 mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-md)]">
            <p className="text-[13.5px] text-[var(--color-text-tertiary)]">{emptyMessage}</p>
          </div>
        )}
      </div>
    );
  },
);
