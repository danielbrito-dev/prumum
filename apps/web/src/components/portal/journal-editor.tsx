'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, DateInput, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type FileVisibility = 'internal' | 'client';

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface JournalEditorProps {
  companyId: string;
  projectId: string;
  itemId: string | null;
  initialData?: {
    title: string;
    content: string;
    entryDate: string;
    visibility: FileVisibility;
  };
}

export function JournalEditor({ companyId, projectId, itemId, initialData }: JournalEditorProps) {
  const router = useRouter();
  const isEdit = Boolean(itemId);

  const [title, setTitle] = useState(initialData?.title ?? '');
  const [content, setContent] = useState(initialData?.content ?? '');
  const [entryDate, setEntryDate] = useState(initialData?.entryDate ?? localToday());
  const [visibility, setVisibility] = useState<FileVisibility>(initialData?.visibility ?? 'internal');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const utils = trpc.useUtils();
  const createEntry = trpc.portalJournal.create.useMutation();
  const updateEntry = trpc.portalJournal.update.useMutation();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      return;
    }

    setSaving(true);

    try {
      if (isEdit && itemId) {
        await updateEntry.mutateAsync({
          id: itemId,
          companyId,
          title: title.trim(),
          content: content.trim() || null,
          visibility,
          entryDate: entryDate || undefined,
        });
      } else {
        await createEntry.mutateAsync({
          companyId,
          projectId,
          title: title.trim(),
          content: content.trim() || undefined,
          visibility,
          entryDate: entryDate || undefined,
        });
      }

      utils.portalJournal.list.invalidate();
      router.push(`/painel/projetos/${projectId}/portal/diario`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  const buttonLabel = saving
    ? 'Salvando…'
    : isEdit
      ? 'Salvar alterações'
      : 'Criar registro';

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título *</Label>
        <Input
          id="title"
          required
          placeholder="Alinhamento com cliente, definição de materiais…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="content">
          Conteúdo <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
        </Label>
        <textarea
          id="content"
          rows={5}
          placeholder="Detalhes do registro, decisões tomadas, próximos passos…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="entryDate">Data do registro</Label>
          <DateInput
            id="entryDate"
            value={entryDate}
            onChange={setEntryDate}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Visibilidade</Label>
          <VisibilityToggle value={visibility} onChange={setVisibility} />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
        >
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
            <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
        <Button type="submit" disabled={saving}>
          {buttonLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push(`/painel/projetos/${projectId}/portal/diario`)}
          disabled={saving}
        >
          {isEdit ? 'Voltar' : 'Cancelar'}
        </Button>
      </div>
    </form>
  );
}
