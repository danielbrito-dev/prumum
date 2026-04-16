'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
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

export default function EditarEntregaPage() {
  const { id: projectId, itemId } = useParams<{ id: string; itemId: string }>();
  const router = useRouter();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: deliveries, isLoading } = trpc.portalDeliveries.list.useQuery(
    { projectId, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const { data: existingCategories } = trpc.portalDeliveries.listCategories.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const item = deliveries?.find((d) => d.id === itemId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [contentType, setContentType] = useState<DeliveryContentType>('file');
  const [visibility, setVisibility] = useState<FileVisibility>('internal');
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (item && !initialized) {
      setTitle(item.title);
      setDescription(item.description ?? '');
      setCategory(item.category ?? '');
      setContentType(item.content_type as DeliveryContentType);
      setVisibility(item.visibility as FileVisibility);
      setInitialized(true);
    }
  }, [item, initialized]);

  const utils = trpc.useUtils();
  const updateDelivery = trpc.portalDeliveries.update.useMutation({
    onSuccess: () => {
      utils.portalDeliveries.list.invalidate();
      router.push(`/painel/projetos/${projectId}/portal/entregas`);
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!companyId) return;

    if (title.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      return;
    }

    updateDelivery.mutate({
      id: itemId,
      companyId,
      title: title.trim(),
      description: description.trim() || null,
      category: category.trim() || null,
      contentType,
      visibility,
    });
  }

  if (isLoading || !item) {
    return (
      <div className="mx-auto max-w-[560px]">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}`} className="hover:text-[var(--color-text-primary)]">{projectId.slice(0, 8)}</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}/portal/entregas`} className="hover:text-[var(--color-text-primary)]">Entregas</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar entrega
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
        {item.title}
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Título *</Label>
          <Input
            id="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">
            Descrição <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
          </Label>
          <textarea
            id="description"
            rows={3}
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
              placeholder="Selecionar ou criar…"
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
          <Button type="submit" disabled={updateDelivery.isPending}>
            {updateDelivery.isPending ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push(`/painel/projetos/${projectId}/portal/entregas`)}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
