'use client';

import { useState } from 'react';
import { Button, Input } from '@prumum/ui';

export type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
};

type CatalogPickerProps = {
  label: string;
  emptyHint: string;
  inlineCreateLabel: string;
  inlineCreatePlaceholder: string;
  items: CatalogItem[];
  isLoading: boolean;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onCreate: (name: string) => Promise<CatalogItem | null>;
  createPending: boolean;
  errorMessage?: string | null;
};

/**
 * Seção colapsável para selecionar itens de um catálogo (cômodos ou fases)
 * com criação inline de novos itens no catálogo.
 */
export function CatalogPicker({
  label,
  emptyHint,
  inlineCreateLabel,
  inlineCreatePlaceholder,
  items,
  isLoading,
  selectedIds,
  onToggle,
  onCreate,
  createPending,
  errorMessage,
}: CatalogPickerProps) {
  const [expanded, setExpanded] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const selectedCount = selectedIds.size;

  async function handleCreate() {
    if (!newName.trim()) return;
    const created = await onCreate(newName.trim());
    if (created) {
      setNewName('');
      setCreating(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex items-center justify-between gap-3 text-left"
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
            {label} {selectedCount > 0 && <span className="font-normal text-[var(--color-text-secondary)]">({selectedCount} selecionad{selectedCount === 1 ? 'o' : 'os'})</span>}
          </span>
          {!expanded && selectedCount === 0 && (
            <span className="text-[12.5px] text-[var(--color-text-tertiary)]">Clique para selecionar</span>
          )}
        </div>
        <svg
          viewBox="0 0 12 12"
          className={`h-3 w-3 shrink-0 text-[var(--color-text-tertiary)] transition-transform ${expanded ? 'rotate-180' : ''}`}
          fill="none"
        >
          <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {expanded && (
        <div className="flex flex-col gap-3 border-t border-[var(--color-border-default)] pt-3">
          {isLoading && (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
              ))}
            </div>
          )}

          {!isLoading && items.length === 0 && !creating && (
            <p className="text-[13px] text-[var(--color-text-tertiary)]">{emptyHint}</p>
          )}

          {!isLoading && items.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {items.map((item) => {
                const checked = selectedIds.has(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-2 py-1.5 transition-colors hover:bg-[var(--color-bg-surface-subtle)]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggle(item.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                    />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[13.5px] font-medium text-[var(--color-text-primary)]">
                        {item.name}
                      </span>
                      {item.description && (
                        <span className="text-[12px] text-[var(--color-text-tertiary)]">{item.description}</span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {/* Inline create */}
          {creating ? (
            <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={inlineCreatePlaceholder}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreate();
                    }
                    if (e.key === 'Escape') {
                      setCreating(false);
                      setNewName('');
                    }
                  }}
                />
              </div>
              {errorMessage && (
                <p className="text-[12.5px] text-[var(--color-error-700)]">{errorMessage}</p>
              )}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCreate}
                  disabled={createPending || !newName.trim()}
                >
                  {createPending ? 'Salvando…' : 'Adicionar ao catálogo'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => { setCreating(false); setNewName(''); }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-md)] px-2 py-1 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {inlineCreateLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
