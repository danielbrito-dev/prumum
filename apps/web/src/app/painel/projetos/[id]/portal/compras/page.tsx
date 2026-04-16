'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type ShoppingContentType = 'pdf' | 'spreadsheet' | 'link' | 'file';

const contentTypeOptions: { value: ShoppingContentType; label: string }[] = [
  { value: 'pdf', label: 'PDF' },
  { value: 'spreadsheet', label: 'Planilha' },
  { value: 'link', label: 'Link' },
  { value: 'file', label: 'Arquivo' },
];

const contentTypeLabel: Record<string, string> = {
  pdf: 'PDF',
  spreadsheet: 'Planilha',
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

export default function ComprasPage() {
  const { id } = useParams<{ id: string }>();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;
  const utils = trpc.useUtils();

  const { data: entries, isLoading } = trpc.portalDeliveries.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const items = entries?.filter((e) => e.section_type === 'shopping_list') ?? [];

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<ShoppingContentType>('pdf');
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [error, setError] = useState<string | null>(null);

  const create = trpc.portalDeliveries.create.useMutation({
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setContentType('pdf');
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
      sectionType: 'shopping_list',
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
          <li className="text-[var(--color-text-secondary)]">Lista de compras</li>
        </ol>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Lista de compras
      </h1>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Listas de materiais, fornecedores e especificações.
      </p>

      {/* Inline form */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-[16px]">Nova lista</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="shopping-title">Título</Label>
              <Input
                id="shopping-title"
                placeholder="Ex: Lista de louças — banheiro social"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="shopping-description">
                Descrição{' '}
                <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
              </Label>
              <Input
                id="shopping-description"
                placeholder="Ex: metais, louças, iluminação"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="shopping-content-type">Tipo de conteúdo</Label>
                <select
                  id="shopping-content-type"
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as ShoppingContentType)}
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

      {/* List of items */}
      <div className="mt-10">
        <p className="technical-label">Listas</p>

        {isLoading ? (
          <div className="mt-4 space-y-0">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center gap-4 border-t border-[var(--color-border-subtle)] py-4"
              >
                <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-5 w-20 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-4 text-[14px] text-[var(--color-text-tertiary)]">
            Nenhuma lista cadastrada ainda. Use o formulário acima para começar.
          </p>
        ) : (
          <div className="mt-4 flex flex-col divide-y divide-[var(--color-border-subtle)] border-y border-[var(--color-border-subtle)]">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-4">
                <span className="flex-1 truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                  {item.title}
                </span>

                {item.description && (
                  <span className="hidden max-w-[200px] truncate text-[13px] text-[var(--color-text-secondary)] sm:block">
                    {item.description}
                  </span>
                )}

                <Badge tone="neutral">
                  {contentTypeLabel[item.content_type] ?? item.content_type}
                </Badge>

                <Badge tone={item.visibility === 'client' ? 'success' : 'neutral'}>
                  {item.visibility === 'client' ? 'cliente' : 'interno'}
                </Badge>

                <span className="whitespace-nowrap text-[13px] text-[var(--color-text-tertiary)]">
                  {formatDate(item.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
