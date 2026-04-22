'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Button, ComboboxCreatable, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';
import { FileUpload, type FileUploadHandle } from '@/components/portal/file-upload';

const contentTypeOptions = [
  { value: 'spreadsheet', label: 'Planilha' },
  { value: 'pdf', label: 'PDF' },
  { value: 'link', label: 'Link externo' },
  { value: 'file', label: 'Arquivo' },
];

export default function NovaListaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const fileUploadRef = useRef<FileUploadHandle>(null);

  const { data: companies, isLoading: loadingCompany } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;
  const { data: categories } = trpc.portalShopping.listCategories.useQuery({ companyId: companyId! }, { enabled: !!companyId });

  const utils = trpc.useUtils();
  const createItem = trpc.portalShopping.create.useMutation();
  const createAsset = trpc.portalShoppingAssets.create.useMutation();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [contentType, setContentType] = useState('spreadsheet');
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const [pendingFiles, setPendingFiles] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) { setError('O título deve ter ao menos 2 caracteres.'); return; }
    setSaving(true);
    try {
      const created = await createItem.mutateAsync({
        companyId: companyId!, projectId: id, title: title.trim(),
        description: description.trim() || undefined, category: category.trim() || undefined,
        contentType: contentType as 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text', visibility,
      });
      if (fileUploadRef.current && fileUploadRef.current.getPendingCount() > 0) {
        const paths = await fileUploadRef.current.uploadAll();
        for (const path of paths) {
          try { await createAsset.mutateAsync({ shoppingItemId: created.id, companyId: companyId!, assetType: contentType as 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text', storagePath: path }); }
          catch { await fileUploadRef.current.rollback(paths); setError('Lista criada mas falha ao registrar anexos.'); setSaving(false); return; }
        }
      }
      utils.portalShopping.list.invalidate();
      router.push(`/painel/projetos/${id}/portal/compras`);
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Erro ao salvar.'); }
    finally { setSaving(false); }
  }

  const buttonLabel = saving ? 'Salvando…' : pendingFiles > 0 ? `Salvar e enviar ${pendingFiles} arquivo${pendingFiles !== 1 ? 's' : ''}` : 'Criar lista';

  return (
    <div className="mx-auto max-w-[640px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link><span>/</span>
        <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link><span>/</span>
        <Link href={`/painel/projetos/${id}/portal/compras`} className="hover:text-[var(--color-text-primary)]">Lista de compras</Link><span>/</span>
        <span className="text-[var(--color-text-secondary)]">Nova</span>
      </nav>
      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">Nova lista de compras</h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">Cadastre uma lista de materiais, fornecedores ou especificações.</p>

      {loadingCompany && <div className="mt-8 space-y-4">{[1,2,3].map(i => <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />)}</div>}

      {!loadingCompany && companyId && (
        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2"><Label htmlFor="title">Título *</Label><Input id="title" required placeholder="Lista de louças — banheiro social" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="desc">Descrição <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span></Label>
            <textarea id="desc" rows={3} placeholder="Metais, louças, iluminação…" value={description} onChange={(e) => setDescription(e.target.value)} className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2"><Label htmlFor="cat">Categoria <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span></Label><ComboboxCreatable id="cat" suggestions={categories ?? []} value={category} onChange={setCategory} placeholder="Louças, Metais, Elétrica…" createLabel="Criar" /></div>
            <div className="flex flex-col gap-2"><Label htmlFor="type">Tipo de conteúdo</Label><Select id="type" value={contentType} onChange={setContentType} options={contentTypeOptions} /></div>
          </div>
          <div className="flex flex-col gap-2"><Label>Visibilidade</Label><VisibilityToggle value={visibility} onChange={setVisibility} /></div>
          <div className="flex flex-col gap-2"><Label>Arquivos</Label><FileUpload ref={fileUploadRef} storagePath={`${companyId}/${id}`} onPendingChange={setPendingFiles} /></div>
          {error && <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"><svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" /><path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg><span>{error}</span></div>}
          <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
            <Button type="submit" disabled={saving}>{buttonLabel}</Button>
            <Button type="button" variant="ghost" onClick={() => router.push(`/painel/projetos/${id}/portal/compras`)} disabled={saving}>Cancelar</Button>
          </div>
        </form>
      )}
    </div>
  );
}
