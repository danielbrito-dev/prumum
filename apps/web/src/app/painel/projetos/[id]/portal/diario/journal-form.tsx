'use client';

import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';
import { trpc } from '@/lib/trpc/client';

export function JournalForm({
  companyId,
  projectId,
  onCreated,
}: {
  companyId: string;
  projectId: string;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [error, setError] = useState<string | null>(null);

  const create = trpc.portalJournal.create.useMutation({
    onSuccess: () => {
      setTitle('');
      setContent('');
      setEntryDate(new Date().toISOString().slice(0, 10));
      setVisibility('internal');
      setError(null);
      onCreated();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Informe o título do registro.');
      return;
    }
    setError(null);
    create.mutate({
      companyId,
      projectId,
      title: title.trim(),
      content: content.trim() || undefined,
      visibility,
      entryDate: entryDate || undefined,
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="journal-title">Título</Label>
        <Input
          id="journal-title"
          placeholder="Alinhamento com cliente, definição de materiais…"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="journal-content">
          Conteúdo <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
        </Label>
        <textarea
          id="journal-content"
          rows={4}
          placeholder="Detalhes do registro…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="journal-date">Data</Label>
          <Input
            id="journal-date"
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            className="w-[180px]"
          />
        </div>
        <VisibilityToggle value={visibility} onChange={setVisibility} />
        <Button type="submit" size="sm" disabled={create.isPending}>
          {create.isPending ? 'Registrando…' : 'Registrar'}
        </Button>
      </div>
      {error && (
        <p className="text-[13px] text-[var(--color-text-error)]" role="alert">{error}</p>
      )}
    </form>
  );
}
