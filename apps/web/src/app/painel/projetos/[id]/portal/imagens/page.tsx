'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type ImageContentType = 'image' | 'link' | 'file';

const contentTypeOptions: { value: ImageContentType; label: string }[] = [
  { value: 'image', label: 'Imagem' },
  { value: 'link', label: 'Link' },
  { value: 'file', label: 'Arquivo' },
];

const contentTypeLabel: Record<string, string> = {
  image: 'Imagem',
  link: 'Link',
  file: 'Arquivo',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ImagensPage() {
  const { id } = useParams<{ id: string }>();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;
  const utils = trpc.useUtils();

  const { data: entries, isLoading } = trpc.portalDeliveries.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const items = entries?.filter((e) => e.section_type === 'images') ?? [];

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<ImageContentType>('image');
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [error, setError] = useState<string | null>(null);

  const create = trpc.portalDeliveries.create.useMutation({
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setContentType('image');
      setVisibility('internal');
      setError(null);
      utils.portalDeliveries.list.invalidate();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      return;
    }
    setError(null);
    create.mutate({
      companyId: companyId!,
      projectId: id,
      title: title.trim(),
      description: description.trim() || undefined,
      contentType,
      visibility,
      sectionType: 'images',
    });
  }

  if (!companyId) {
    return <p className="text-[var(--color-text-secondary)]">Carregando…</p>;
  }

  return (
    <div className="mx-auto max-w-[960px]">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
          <li>
            <Link
              href="/painel/projetos"
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              Projetos
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/painel/projetos/${id}`}
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              {id.slice(0, 8)}…
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-text-secondary)]">Imagens e 3D</li>
        </ol>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Imagens e 3D
      </h1>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Materiais visuais produzidos ao longo do projeto.
      </p>

      {/* Inline form */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-[16px]">Novo material visual</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="img-title">Título</Label>
              <Input
                id="img-title"
                placeholder="Ex: Render sala de estar — v2"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="img-description">
                Descrição{' '}
                <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
              </Label>
              <textarea
                id="img-description"
                rows={3}
                placeholder="Contexto ou observações sobre este material…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="img-content-type">Tipo de conteúdo</Label>
                <select
                  id="img-content-type"
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as ImageContentType)}
                  className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
                >
                  {contentTypeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <VisibilityToggle value={visibility} onChange={setVisibility} />

              <Button type="submit" size="sm" disabled={create.isPending}>
                {create.isPending ? 'Publicando…' : 'Publicar'}
              </Button>
            </div>

            {error && (
              <p className="text-[13px] text-[var(--color-text-error)]" role="alert">
                {error}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Grid of items */}
      <div className="mt-10">
        <p className="technical-label">Materiais</p>

        {isLoading ? (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-4 text-[14px] text-[var(--color-text-tertiary)]">
            Nenhum material visual adicionado ainda. Use o formulário acima para começar.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((item) => (
              <Card key={item.id}>
                <CardContent className="pt-5">
                  <p className="truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-[13px] text-[var(--color-text-secondary)]">
                      {item.description}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">
                      {contentTypeLabel[item.content_type] ?? item.content_type}
                    </Badge>
                    <Badge tone={item.visibility === 'client' ? 'success' : 'neutral'}>
                      {item.visibility === 'client' ? 'cliente' : 'interno'}
                    </Badge>
                    <span className="ml-auto text-[12px] text-[var(--color-text-tertiary)]">
                      {formatDate(item.created_at)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
