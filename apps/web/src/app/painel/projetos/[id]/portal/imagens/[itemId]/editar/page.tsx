'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Button, ComboboxCreatable, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';
import { FileUpload, type FileUploadHandle } from '@/components/portal/file-upload';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const contentTypeOptions = [
  { value: 'image', label: 'Imagem / Foto' },
  { value: 'file', label: 'Arquivo 3D' },
  { value: 'pdf', label: 'PDF / Prancha' },
  { value: 'link', label: 'Link externo' },
];

const assetMeta: Record<string, { label: string; color: string; bg: string }> = {
  file:  { label: 'ARQ', color: 'var(--color-neutral-600)',  bg: 'var(--color-neutral-200)' },
  image: { label: 'IMG', color: 'var(--color-info-500)',     bg: 'var(--color-info-100)' },
  pdf:   { label: 'PDF', color: 'var(--color-error-500)',    bg: 'color-mix(in oklab, var(--color-error-500) 14%, white)' },
  link:  { label: 'URL', color: 'var(--color-warning-500)',  bg: 'var(--color-warning-100)' },
};

export default function EditarMaterialPage() {
  const { id: projectId, itemId } = useParams<{ id: string; itemId: string }>();
  const router = useRouter();
  const fileUploadRef = useRef<FileUploadHandle>(null);

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: items, isLoading: loadingItem } = trpc.portalImages.list.useQuery(
    { projectId, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );
  const item = items?.find((d) => d.id === itemId);

  const { data: existingCategories } = trpc.portalImages.listCategories.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: assets } = trpc.portalImageAssets.list.useQuery(
    { imageItemId: itemId, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const utils = trpc.useUtils();
  const updateItem = trpc.portalImages.update.useMutation();
  const createAsset = trpc.portalImageAssets.create.useMutation({ onSuccess: () => utils.portalImageAssets.list.invalidate() });
  const deleteAsset = trpc.portalImageAssets.delete.useMutation({ onSuccess: () => utils.portalImageAssets.list.invalidate() });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [contentType, setContentType] = useState('image');
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [pendingFiles, setPendingFiles] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Pre-fill form quando item carrega
  if (item && !initialized) {
    setTitle(item.title);
    setDescription(item.description ?? '');
    setCategory(item.category ?? '');
    setContentType(item.content_type);
    setVisibility(item.visibility as 'internal' | 'client');
    setInitialized(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) { setError('O título deve ter ao menos 2 caracteres.'); return; }

    setSaving(true);

    try {
      await updateItem.mutateAsync({
        id: itemId,
        companyId: companyId!,
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        contentType: contentType as 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text',
        visibility,
      });

      // Upload novos arquivos
      if (fileUploadRef.current && fileUploadRef.current.getPendingCount() > 0) {
        const uploadedPaths = await fileUploadRef.current.uploadAll();
        for (const path of uploadedPaths) {
          try {
            await createAsset.mutateAsync({
              imageItemId: itemId,
              companyId: companyId!,
              assetType: contentType as 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text',
              storagePath: path,
            });
          } catch {
            await fileUploadRef.current.rollback(uploadedPaths);
            setError('Alterações salvas mas falha ao registrar novos anexos.');
            setSaving(false);
            return;
          }
        }
      }

      utils.portalImages.list.invalidate();
      utils.portalImageAssets.list.invalidate();
      router.push(`/painel/projetos/${projectId}/portal/imagens`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteAsset(assetId: string, storagePath?: string | null) {
    deleteAsset.mutate({ id: assetId, companyId: companyId!, storagePath: storagePath ?? undefined });
  }

  async function openFile(storagePath: string) {
    const supabase = createBrowserSupabase();
    const { data } = await supabase.storage.from('project-files').createSignedUrl(storagePath, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  }

  const isLoading = loadingItem || !item || !companyId;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[640px]">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  const buttonLabel = saving
    ? 'Salvando…'
    : pendingFiles > 0
      ? `Salvar e enviar ${pendingFiles} arquivo${pendingFiles !== 1 ? 's' : ''}`
      : 'Salvar alterações';

  return (
    <div className="mx-auto max-w-[640px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}`} className="hover:text-[var(--color-text-primary)]">{projectId.slice(0, 8)}</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${projectId}/portal/imagens`} className="hover:text-[var(--color-text-primary)]">Imagens e 3D</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar material
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">{item.title}</p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Título *</Label>
          <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">
            Descrição <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
          </Label>
          <textarea
            id="description"
            rows={3}
            placeholder="Contexto ou observações…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="category">Categoria</Label>
            <ComboboxCreatable id="category" suggestions={existingCategories ?? []} value={category} onChange={setCategory} placeholder="Fotos da obra, 3D…" createLabel="Criar" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="contentType">Tipo</Label>
            <Select id="contentType" value={contentType} onChange={setContentType} options={contentTypeOptions} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Visibilidade</Label>
          <VisibilityToggle value={visibility} onChange={setVisibility} />
        </div>

        {/* Assets existentes */}
        {assets && assets.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label>Arquivos salvos</Label>
            <div className="divide-y divide-[var(--color-border-default)] rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
              {assets.map((asset) => {
                const meta = assetMeta[asset.asset_type] ?? assetMeta.file!;
                const fileName = asset.storage_path?.split('/').pop()?.replace(/^\d+-/, '') ?? null;
                return (
                  <div key={asset.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: meta.bg, color: meta.color }}>
                      <span className="text-[10px] font-bold">{meta.label}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      {asset.storage_path && (
                        <button type="button" onClick={() => openFile(asset.storage_path!)} className="group block truncate text-left text-[14px] font-medium text-[var(--color-text-primary)]">
                          <span className="relative">
                            {fileName}
                            <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                          </span>
                        </button>
                      )}
                      {asset.external_url && (
                        <a href={asset.external_url} target="_blank" rel="noopener noreferrer" className="block truncate text-[14px] font-medium text-[var(--color-text-primary)] hover:underline">
                          {asset.external_url.replace(/^https?:\/\//, '').slice(0, 50)}
                        </a>
                      )}
                      <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">{new Date(asset.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAsset(asset.id, asset.storage_path)}
                      disabled={deleteAsset.isPending}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                      title="Remover"
                    >
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Novos uploads */}
        <div className="flex flex-col gap-2">
          <Label>Adicionar arquivos</Label>
          <FileUpload
            ref={fileUploadRef}
            storagePath={`${companyId}/${projectId}`}
            accept="image/*,.pdf,.skp,.max,.blend,.3dm,.dwg,.obj,.fbx,.glb,.gltf"
            onPendingChange={setPendingFiles}
          />
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button type="submit" disabled={saving}>{buttonLabel}</Button>
          <Button type="button" variant="ghost" onClick={() => router.push(`/painel/projetos/${projectId}/portal/imagens`)} disabled={saving}>Voltar</Button>
        </div>
      </form>
    </div>
  );
}
