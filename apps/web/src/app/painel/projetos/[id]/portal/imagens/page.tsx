'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { createBrowserSupabase } from '@/lib/supabase/browser';

/* ── helpers ─────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

const visibilityOptions = [
  { value: '', label: 'Todos' },
  { value: 'internal', label: 'Interno' },
  { value: 'client', label: 'Visível p/ cliente' },
];

const categoryFilter = [
  { value: '', label: 'Todas categorias' },
  { value: 'FOTOS DA OBRA', label: 'Fotos da obra' },
  { value: '3D', label: '3D e renders' },
];

/* ── thumbnail com signed URL ────────────────────────────── */

function Thumbnail({ storagePath, alt }: { storagePath: string | null; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!storagePath) return;
    let cancelled = false;
    const supabase = createBrowserSupabase();
    supabase.storage.from('project-files').createSignedUrl(storagePath, 3600).then(({ data }) => {
      if (!cancelled && data?.signedUrl) setUrl(data.signedUrl);
    });
    return () => { cancelled = true; };
  }, [storagePath]);

  if (!url) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--color-bg-surface-subtle)]">
        <svg viewBox="0 0 24 24" className="h-8 w-8 text-[var(--color-text-tertiary)]" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-105"
      loading="lazy"
    />
  );
}

/* ── page ────────────────────────────────────────────────── */

export default function ImagensPage() {
  const { id } = useParams<{ id: string }>();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: items, isLoading: loadingItems } = trpc.portalImages.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: assetCounts } = trpc.portalImageAssets.countByItem.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const toggleVis = trpc.portalImages.update.useMutation({
    onSuccess: () => utils.portalImages.list.invalidate(),
  });
  const deleteMut = trpc.portalImages.delete.useMutation({
    onSuccess: () => utils.portalImages.list.invalidate(),
  });

  // Buscar primeiro asset de cada item pra usar como thumbnail
  const [thumbnails, setThumbnails] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!items || !companyId) return;
    let cancelled = false;
    const supabase = createBrowserSupabase();

    async function loadThumbnails() {
      const map: Record<string, string | null> = {};
      for (const item of items!) {
        const { data } = await supabase
          .from('project_image_assets')
          .select('storage_path')
          .eq('image_item_id', item.id)
          .not('storage_path', 'is', null)
          .order('created_at', { ascending: true })
          .limit(1);
        map[item.id] = (data as { storage_path: string | null }[] | null)?.[0]?.storage_path ?? null;
      }
      if (!cancelled) setThumbnails(map);
    }
    loadThumbnails();
    return () => { cancelled = true; };
  }, [items, companyId]);

  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const [confirmToggle, setConfirmToggle] = useState<{ id: string; current: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!items) return [];
    let r = items;
    if (visFilter) r = r.filter((d) => d.visibility === visFilter);
    if (catFilter) r = r.filter((d) => (d.category ?? '').toUpperCase() === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((d) => d.title.toLowerCase().includes(q) || (d.description ?? '').toLowerCase().includes(q));
    }
    return r;
  }, [items, visFilter, catFilter, search]);

  useEffect(() => { setPage(1); }, [search, visFilter, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const isLoading = !companyId || loadingItems;

  function confirmVisChange() {
    if (!companyId || !confirmToggle) return;
    toggleVis.mutate(
      { id: confirmToggle.id, companyId, visibility: confirmToggle.current === 'client' ? 'internal' : 'client' },
      { onSettled: () => setConfirmToggle(null) },
    );
  }

  function confirmDel() {
    if (!companyId || !confirmDelete) return;
    setDeletingId(confirmDelete.id);
    deleteMut.mutate(
      { id: confirmDelete.id, companyId },
      { onSettled: () => { setDeletingId(null); setConfirmDelete(null); } },
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      {/* breadcrumb + voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Imagens e 3D</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden sm:inline">Voltar ao projeto</span>
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      {/* header */}
      <Reveal delay={40}>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Imagens e 3D</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Imagens e 3D
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Fotos da obra e visualizacoes 3D produzidas ao longo do projeto.
            </p>
          </div>
          <Link
            href={`/painel/projetos/${id}/portal/imagens/novo`}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">Novo material</span>
          </Link>
        </header>
      </Reveal>

      {/* filtros */}
      {!isLoading && items && items.length > 0 && (
        <Reveal delay={60}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '180px' }}>
              <Select value={catFilter} onChange={setCatFilter} options={categoryFilter} placeholder="Todas categorias" />
            </div>
            <div style={{ width: '160px' }}>
              <Select value={visFilter} onChange={setVisFilter} options={visibilityOptions} placeholder="Todos" />
            </div>
            <div className="flex-1" style={{ minWidth: '180px', maxWidth: '280px' }}>
              <Input placeholder="Buscar por título…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </Reveal>
      )}

      {/* loading */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
              <div className="aspect-[4/3] bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-col gap-2 p-4">
                <div className="h-4 w-3/4 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-1/2 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* vazio */}
      {!isLoading && items && items.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-info-100)] text-[var(--color-info-500)]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-[var(--color-text-secondary)]">Nenhuma imagem ou material 3D adicionado ainda.</p>
          <Link
            href={`/painel/projetos/${id}/portal/imagens/novo`}
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
          >
            Adicionar primeiro material
          </Link>
        </div>
      )}

      {/* filtro sem resultado */}
      {!isLoading && items && items.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum material encontrado com esses filtros.</p>
        </div>
      )}

      {/* galeria grid */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((item) => {
            const thumbPath = thumbnails[item.id];
            const count = assetCounts?.[item.id] ?? 0;

            return (
              <div
                key={item.id}
                className="group/card overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
              >
                {/* thumbnail */}
                <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-bg-surface-subtle)]">
                  <Thumbnail storagePath={thumbPath ?? null} alt={item.title} />

                  {/* overlay com ações no hover */}
                  <div className="absolute inset-0 flex items-start justify-end gap-1 bg-gradient-to-b from-black/40 via-transparent to-transparent p-2 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100">
                    <Link
                      href={`/painel/projetos/${id}/portal/imagens/${item.id}/editar`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-white/90 text-[var(--color-text-secondary)] backdrop-blur-sm transition-colors hover:bg-white hover:text-[var(--color-text-primary)]"
                      title="Editar"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ id: item.id, title: item.title })}
                      disabled={deletingId === item.id}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-white/90 text-[var(--color-text-secondary)] backdrop-blur-sm transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                      title="Excluir"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>

                  {/* contagem de anexos */}
                  {count > 1 && (
                    <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                      <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none">
                        <path d="M7.5 2L4 5.5a2.1 2.1 0 0 0 3 3L11 4.5a1.4 1.4 0 0 0-2-2L5 6.5a.7.7 0 0 0 1 1L9.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {count}
                    </div>
                  )}
                </div>

                {/* info */}
                <div className="flex flex-col gap-1.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">
                      {item.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setConfirmToggle({ id: item.id, current: item.visibility })}
                      disabled={toggleVis.isPending}
                      className="shrink-0 transition-transform hover:scale-105 disabled:opacity-50"
                    >
                      {item.visibility === 'client' ? (
                        <span className="inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-[var(--color-success-100)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-success-700)]">
                          <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none"><path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          Cliente
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-[var(--radius-full)] px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 15%, white)', color: 'var(--color-brand-accent)' }}>
                          <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none"><path d="M1 4h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                          Interno
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-[11.5px] text-[var(--color-text-tertiary)]">
                    {item.category && (
                      <>
                        <span className="font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--color-brand-accent)' }}>
                          {item.category}
                        </span>
                        <span>·</span>
                      </>
                    )}
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* paginação */}
      {!isLoading && filtered.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-4">
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none"><path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Anterior
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="contents">
                  {idx > 0 && arr[idx - 1]! < p - 1 && <span className="px-0.5 text-[12px] text-[var(--color-text-tertiary)]">…</span>}
                  <button type="button" onClick={() => setPage(p)} className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-[var(--radius-md)] px-1.5 text-[13px] font-medium transition-colors ${p === page ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{p}</button>
                </span>
              ))}

            <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              Próximo
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" fill="none"><path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[12px] text-[var(--color-text-tertiary)]">{(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} de {filtered.length} {filtered.length !== 1 ? 'materiais' : 'material'}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-[var(--color-text-tertiary)]">Por página:</span>
              {[12, 24, 48].map((n) => (
                <button key={n} type="button" onClick={() => { setPerPage(n); setPage(1); }} className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium transition-colors ${n === perPage ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* modal visibilidade */}
      {confirmToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]" style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}>
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: confirmToggle.current === 'client' ? 'color-mix(in oklab, var(--color-brand-accent) 15%, white)' : 'var(--color-success-100)', color: confirmToggle.current === 'client' ? 'var(--color-brand-accent)' : 'var(--color-success-700)' }}>
                {confirmToggle.current === 'client' ? (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" transform="rotate(45 8 8)" /></svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">Alterar visibilidade</h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  {confirmToggle.current === 'client'
                    ? 'Este material ficará visível apenas internamente. O cliente não terá mais acesso.'
                    : 'Este material ficará visível para o cliente no portal do projeto.'}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmToggle(null)} disabled={toggleVis.isPending}>Cancelar</Button>
              <Button size="sm" onClick={confirmVisChange} disabled={toggleVis.isPending}>
                {toggleVis.isPending ? 'Alterando…' : confirmToggle.current === 'client' ? 'Tornar interno' : 'Tornar visível'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* modal exclusão — com confirmação de nome (tem anexos) */}
      {confirmDelete && (
        <DeleteConfirmModal title={confirmDelete.title} deleting={deletingId === confirmDelete.id} onConfirm={confirmDel} onCancel={() => setConfirmDelete(null)} />
      )}
    </div>
  );
}

function DeleteConfirmModal({ title, deleting, onConfirm, onCancel }: { title: string; deleting: boolean; onConfirm: () => void; onCancel: () => void }) {
  const [typed, setTyped] = useState('');
  const matches = typed.trim().toLowerCase() === title.trim().toLowerCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]" style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}>
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div>
            <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">Excluir material</h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Essa ação não pode ser desfeita. Todos os arquivos anexados serão removidos. Para confirmar, digite o nome do material:
            </p>
          </div>
        </div>
        <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-3 py-2">
          <p className="font-[var(--font-mono)] text-[13px] text-[var(--color-text-primary)]">{title}</p>
        </div>
        <div className="mt-4">
          <input type="text" autoFocus placeholder="Digite o nome para confirmar" value={typed} onChange={(e) => setTyped(e.target.value)} className="flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-error-500)] focus:outline-none" />
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={deleting}>Cancelar</Button>
          <button type="button" onClick={onConfirm} disabled={!matches || deleting} className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-40 disabled:hover:bg-[var(--color-error-500)]">
            {deleting ? (
              <><svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" /><path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> Excluindo…</>
            ) : (
              <><svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none"><path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg> Excluir permanentemente</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
