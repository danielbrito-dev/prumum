'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Button, ComboboxCreatable, Input, Label, Select, Tabs } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';
import { FileUpload, type FileUploadHandle } from '@/components/portal/file-upload';
import { createBrowserSupabase } from '@/lib/supabase/browser';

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

const assetMeta: Record<string, { label: string; color: string; bg: string }> = {
  file:        { label: 'ARQ', color: 'var(--color-neutral-600)',  bg: 'var(--color-neutral-200)' },
  image:       { label: 'IMG', color: 'var(--color-info-500)',     bg: 'var(--color-info-100)' },
  pdf:         { label: 'PDF', color: 'var(--color-error-500)',    bg: 'color-mix(in oklab, var(--color-error-500) 14%, white)' },
  spreadsheet: { label: 'XLS', color: 'var(--color-success-500)',  bg: 'var(--color-success-100)' },
  link:        { label: 'URL', color: 'var(--color-warning-500)',  bg: 'var(--color-warning-100)' },
  rich_text:   { label: 'TXT', color: 'var(--color-brand-accent)', bg: 'color-mix(in oklab, var(--color-brand-accent) 14%, white)' },
};

interface DeliveryEditorProps {
  companyId: string;
  projectId: string;
  itemId: string | null;
  /** Tipo de seção — default 'deliveries'. Usado no create. */
  sectionType?: 'deliveries' | 'images' | 'shopping_list' | 'client_manual' | 'construction_manual';
  /** URL de redirecionamento após salvar. Default: /portal/entregas */
  redirectTo?: string;
  initialData?: {
    title: string;
    description: string;
    category: string;
    contentType: DeliveryContentType;
    visibility: FileVisibility;
    stageId?: string | null;
    serviceId?: string | null;
  };
}

export function DeliveryEditor({ companyId, projectId, itemId, sectionType = 'deliveries', redirectTo, initialData }: DeliveryEditorProps) {
  const router = useRouter();
  const isEdit = Boolean(itemId);
  const fileUploadRef = useRef<FileUploadHandle>(null);

  const [activeTab, setActiveTab] = useState('info');
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [category, setCategory] = useState(initialData?.category ?? '');
  const [contentType, setContentType] = useState<DeliveryContentType>(initialData?.contentType ?? 'file');
  const [visibility, setVisibility] = useState<FileVisibility>(initialData?.visibility ?? 'internal');
  const [stageId, setStageId] = useState<string>(initialData?.stageId ?? '');
  const [serviceId, setServiceId] = useState<string>(initialData?.serviceId ?? '');
  const [linkUrl, setLinkUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = useState(0);
  const [saving, setSaving] = useState(false);

  const { data: existingCategories } = trpc.portalDeliveries.listCategories.useQuery({ companyId });

  const { data: stages } = trpc.projectStages.list.useQuery(
    { projectId, companyId },
  );

  const { data: services } = trpc.services.list.useQuery(
    { companyId, enabledOnly: true },
  );

  const { data: assets } = trpc.portalDeliveryAssets.list.useQuery(
    { deliveryItemId: itemId!, companyId },
    { enabled: Boolean(itemId) },
  );

  const utils = trpc.useUtils();

  const createDelivery = trpc.portalDeliveries.create.useMutation();
  const updateDelivery = trpc.portalDeliveries.update.useMutation();

  const createAsset = trpc.portalDeliveryAssets.create.useMutation({
    onSuccess: () => utils.portalDeliveryAssets.list.invalidate(),
  });

  const deleteAsset = trpc.portalDeliveryAssets.delete.useMutation({
    onSuccess: () => utils.portalDeliveryAssets.list.invalidate(),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      setActiveTab('info');
      return;
    }

    setSaving(true);

    try {
      let savedItemId = itemId;

      // 1. Salvar/criar a entrega
      if (isEdit && itemId) {
        await updateDelivery.mutateAsync({
          id: itemId,
          companyId,
          title: title.trim(),
          description: description.trim() || null,
          category: category.trim() || null,
          contentType,
          visibility,
          stageId: stageId || null,
          serviceId: serviceId || null,
        });
      } else {
        const created = await createDelivery.mutateAsync({
          companyId,
          projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          category: category.trim() || undefined,
          contentType,
          visibility,
          sectionType,
          stageId: stageId || null,
          serviceId: serviceId || null,
        });
        savedItemId = created.id;
      }

      // 2. Se tem arquivos na fila, subir agora
      let uploadedPaths: string[] = [];
      if (fileUploadRef.current && fileUploadRef.current.getPendingCount() > 0) {
        uploadedPaths = await fileUploadRef.current.uploadAll();

        // 3. Registrar cada arquivo subido como asset
        for (const path of uploadedPaths) {
          try {
            await createAsset.mutateAsync({
              deliveryItemId: savedItemId!,
              companyId,
              assetType: contentType,
              storagePath: path,
            });
          } catch (assetErr) {
            // Rollback: remove os arquivos já subidos do Storage
            // eslint-disable-next-line no-console
            console.error('[delivery-editor] Asset register failed, rolling back:', assetErr);
            await fileUploadRef.current.rollback(uploadedPaths);
            setError('Material salvo mas falha ao registrar anexos. Os arquivos foram removidos. Tente novamente.');
            setSaving(false);
            return;
          }
        }
      }

      // 4. Sucesso — redirecionar
      utils.portalDeliveries.list.invalidate();
      utils.portalDeliveryAssets.list.invalidate();

      router.push(backUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  const backUrl = redirectTo ?? `/painel/projetos/${projectId}/portal/entregas`;

  function handleAddLink() {
    if (!itemId || !linkUrl.trim()) return;
    createAsset.mutate({ deliveryItemId: itemId, companyId, assetType: 'link', externalUrl: linkUrl.trim() });
    setLinkUrl('');
  }

  function handleDeleteAsset(assetId: string, storagePath?: string | null) {
    deleteAsset.mutate({ id: assetId, companyId, storagePath: storagePath ?? undefined });
  }

  async function openFile(storagePath: string) {
    try {
      const supabase = createBrowserSupabase();
      const { data, error: signError } = await supabase.storage
        .from('project-files')
        .createSignedUrl(storagePath, 3600);
      if (signError || !data?.signedUrl) { setError('Não foi possível abrir o arquivo.'); return; }
      window.open(data.signedUrl, '_blank');
    } catch { setError('Não foi possível abrir o arquivo.'); }
  }

  async function downloadFile(storagePath: string, fileName: string) {
    try {
      const supabase = createBrowserSupabase();
      const { data, error: dlError } = await supabase.storage.from('project-files').download(storagePath);
      if (dlError || !data) { setError('Não foi possível baixar o arquivo.'); return; }
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { setError('Não foi possível baixar o arquivo.'); }
  }

  // Texto do botão muda se tem arquivos na fila
  const buttonLabel = saving
    ? 'Salvando…'
    : pendingFiles > 0
      ? `Salvar e enviar ${pendingFiles} anexo${pendingFiles !== 1 ? 's' : ''}`
      : isEdit
        ? 'Salvar alterações'
        : 'Criar material';

  const tabs = [
    {
      id: 'info',
      label: 'Informações',
      icon: (
        <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
          <path d="M3 3h8M3 7h5M3 11h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'attachments',
      label: 'Anexos',
      icon: (
        <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
          <path d="M7.5 2L4 5.5a2.1 2.1 0 0 0 3 3L11 4.5a1.4 1.4 0 0 0-2-2L5 6.5a.7.7 0 0 0 1 1L9.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      badge: (assets?.length ?? 0) + pendingFiles || undefined,
    },
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col" noValidate>
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab: Informações */}
      {activeTab === 'info' && (
        <div className="flex flex-col gap-5 pt-6">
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
          {/* Fase e Serviço (opcionais) */}
          <div className="grid gap-5 md:grid-cols-2">
            {stages && stages.length > 0 && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="stageId">
                  Fase <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
                </Label>
                <Select
                  id="stageId"
                  value={stageId}
                  onChange={setStageId}
                  options={[
                    { value: '', label: 'Nenhuma' },
                    ...stages.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                  placeholder="Vincular a uma fase"
                />
              </div>
            )}
            {services && services.length > 0 && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="serviceId">
                  Serviço <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
                </Label>
                <Select
                  id="serviceId"
                  value={serviceId}
                  onChange={setServiceId}
                  options={[
                    { value: '', label: 'Nenhum' },
                    ...services.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                  placeholder="Vincular a um serviço"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Visibilidade</Label>
            <VisibilityToggle value={visibility} onChange={setVisibility} />
          </div>
        </div>
      )}

      {/* Tab: Anexos */}
      {activeTab === 'attachments' && (
        <div className="flex flex-col gap-5 pt-6">
          {/* Anexos já salvos (só no edit) */}
          {itemId && assets && assets.length > 0 && (
            <div>
              <p className="mb-2 text-[12px] font-medium text-[var(--color-text-secondary)]">
                Anexos salvos
              </p>
              <div className="divide-y divide-[var(--color-border-default)] rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
                {assets.map((asset) => {
                  const meta = assetMeta[asset.asset_type] ?? assetMeta.file!;
                  const fileName = asset.storage_path?.split('/').pop()?.replace(/^\d+-/, '') ?? null;
                  return (
                    <div key={asset.id} className="flex items-center gap-3 px-4 py-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                      >
                        <span className="text-[10px] font-bold">{meta.label}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        {asset.storage_path && (
                          <button
                            type="button"
                            onClick={() => openFile(asset.storage_path!)}
                            className="group block truncate text-left text-[14px] font-medium text-[var(--color-text-primary)]"
                          >
                            <span className="relative">
                              {fileName}
                              <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                            </span>
                          </button>
                        )}
                        {asset.external_url && (
                          <a
                            href={asset.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group block truncate text-[14px] font-medium text-[var(--color-text-primary)]"
                          >
                            <span className="relative">
                              {asset.external_url.replace(/^https?:\/\//, '').slice(0, 50)}
                              <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                            </span>
                          </a>
                        )}
                        <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
                          {new Date(asset.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {asset.storage_path && (
                          <button
                            type="button"
                            onClick={() => downloadFile(asset.storage_path!, fileName ?? 'arquivo')}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                            title="Baixar"
                          >
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                              <path d="M8 2v8M8 10l-3-3M8 10l3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M3 13h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                            </svg>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAsset(asset.id, asset.storage_path)}
                          disabled={deleteAsset.isPending}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                          title="Remover"
                        >
                          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Upload de novos arquivos */}
          <div>
            <p className="mb-2 text-[12px] font-medium text-[var(--color-text-secondary)]">
              Adicionar arquivos
            </p>
            <FileUpload
              ref={fileUploadRef}
              storagePath={`${companyId}/${projectId}`}
              onPendingChange={setPendingFiles}
            />
          </div>

          {/* Adicionar link (só no edit — precisa do itemId) */}
          {itemId && (
            <div>
              <p className="mb-2 text-[12px] font-medium text-[var(--color-text-secondary)]">
                Adicionar link
              </p>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="Colar link externo (Google Drive, Dropbox…)"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLink(); } }}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddLink}
                  disabled={!linkUrl.trim() || createAsset.isPending}
                >
                  {createAsset.isPending ? '…' : 'Adicionar'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Erro + Ações */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
        >
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
            <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
        <Button type="submit" disabled={saving}>
          {buttonLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push(backUrl)}
          disabled={saving}
        >
          {isEdit ? 'Voltar' : 'Cancelar'}
        </Button>
      </div>
    </form>
  );
}
