'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, ComboboxCreatable, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type DeliveryContentType = 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text';
type FileVisibility = 'internal' | 'client';

const contentTypeOptions = [
  { value: 'file', label: 'Arquivo' },
  { value: 'image', label: 'Imagem' },
  { value: 'pdf', label: 'PDF' },
  { value: 'spreadsheet', label: 'Planilha' },
  { value: 'link', label: 'Link' },
  { value: 'rich_text', label: 'Texto rico' },
];

export function DeliveryForm({ companyId, projectId }: { companyId: string; projectId: string }) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [contentType, setContentType] = useState<DeliveryContentType>('file');
  const [visibility, setVisibility] = useState<FileVisibility>('internal');
  const [error, setError] = useState<string | null>(null);

  const { data: existingCategories } = trpc.portalDeliveries.listCategories.useQuery(
    { companyId },
    { enabled: Boolean(companyId) },
  );

  const utils = trpc.useUtils();
  const createDelivery = trpc.portalDeliveries.create.useMutation({
    onSuccess: () => {
      utils.portalDeliveries.list.invalidate();
      router.push(`/painel/projetos/${projectId}/portal/entregas`);
      router.refresh();
    },
    onError: (err) => setError(err.message || 'Não foi possível criar a entrega.'),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      return;
    }

    createDelivery.mutate({
      companyId,
      projectId,
      title: title.trim(),
      description: description.trim() || undefined,
      category: category.trim() || undefined,
      contentType,
      visibility,
    });
  }

  const loading = createDelivery.isPending;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título *</Label>
        <Input
          id="title"
          placeholder="Ex: Projeto executivo — Planta baixa"
          autoFocus
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">
          Descrição <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
        </Label>
        <textarea
          id="description"
          rows={3}
          placeholder="Breve descrição do conteúdo ou finalidade"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="category">
            Categoria <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
          </Label>
          <ComboboxCreatable
            id="category"
            suggestions={existingCategories ?? []}
            value={category}
            onChange={setCategory}
            placeholder="Selecionar ou criar categoria…"
            createLabel="Criar"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="contentType">Tipo de conteúdo</Label>
          <Select
            id="contentType"
            value={contentType}
            onChange={(v) => setContentType(v as DeliveryContentType)}
            options={contentTypeOptions}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Visibilidade</Label>
        <VisibilityToggle value={visibility} onChange={setVisibility} />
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
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando…' : 'Criar entrega'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push(`/painel/projetos/${projectId}/portal/entregas`)}
          disabled={loading}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
