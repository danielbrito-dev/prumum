'use client';

import { useState } from 'react';
import { cn } from './cn';

export interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  return (
    <div className={cn('flex gap-0 border-b border-[var(--color-border-default)]', className)}>
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative flex items-center gap-2 px-4 py-3 text-[13.5px] font-medium transition-colors',
              active
                ? 'text-[var(--color-text-primary)]'
                : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]',
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold',
                  active
                    ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                    : 'bg-[var(--color-neutral-200)] text-[var(--color-text-secondary)]',
                )}
              >
                {tab.badge}
              </span>
            )}
            {active && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[var(--color-brand-primary)]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
