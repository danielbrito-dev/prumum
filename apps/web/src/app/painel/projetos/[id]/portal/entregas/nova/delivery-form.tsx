'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type DeliveryContentType = 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text';
type FileVisibility = 'internal' | 'client';

const contentTypeOptions: { value: DeliveryContentType; label: string }[] = [
  { value: 'file', label: 'Arquivo' },
  { value: 'image', label: 'Imagem' },
  { value: 'pdf', label: 'PDF' },
  { value: 'spreadsheet', label: 'Planilha' },
  { value: 'link', label: 'Link' },
  { value: 'rich_text', label: 'Texto rico' },
];

interface DeliveryFormProps {
  companyId: string;
  projectId: string;
}

export function DeliveryForm({ companyId, projectId }: DeliveryFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [contentType, setContentType] = useState<DeliveryContentType>('file');
  const [visibility, setVisibility] = useState<FileVisibility>('internal');
  const [error, setError] = useState<string | null>(null);

  const createDelivery = trpc.portalDeliveries.create.useMutation({
    onSuccess: () => {
      router.push(`/painel/projetos/${projectId}/portal/entregas`);
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Não foi possível criar a entrega. Tente novamente.');
    },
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
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {/* Título */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título</Label>
        <Input
          id="title"
          name="title"
          type="text"
          placeholder="Ex: Projeto executivo — Planta baixa"
          autoFocus
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* Descrição */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">
          Descrição{' '}
          <span className="text-[var(--color-text-tertiary)] font-normal">(opcional)</span>
        </Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          placeholder="Breve descrição do conteúdo ou finalidade deste item"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-[15px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-placeholder)] transition-colors focus:border-[var(--color-brand-primary)] focus:outline-none resize-none"
        />
      </div>

      {/* Categoria */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="category">
          Categoria{' '}
          <span className="text-[var(--color-text-tertiary)] font-normal">(opcional)</span>
        </Label>
        <Input
          id="category"
          name="category"
          type="text"
          placeholder="Ex: detalhamento, marcenaria, elétrica"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>

      {/* Tipo de conteúdo */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="contentType">Tipo de conteúdo</Label>
        <select
          id="contentType"
          name="contentType"
          value={contentType}
          onChange={(e) => setContentType(e.target.value as DeliveryContentType)}
          className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[15px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-brand-primary)] focus:outline-none"
        >
          {contentTypeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Visibilidade */}
      <div className="flex flex-col gap-2">
        <Label>Visibilidade</Label>
        <VisibilityToggle value={visibility} onChange={setVisibility} />
      </div>

      {/* Inline error */}
      {error && (
        <p role="alert" className="text-[13px] text-[var(--color-text-error)]">
          {error}
        </p>
      )}

      {/* Footer actions */}
      <div className="flex items-center gap-3 pt-1">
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
