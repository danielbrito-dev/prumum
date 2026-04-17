'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { createBrowserSupabase } from '@/lib/supabase/browser';

/* ── tipos de asset e metadados visuais ────────────────────── */

const assetMeta: Record<string, { label: string; color: string; bg: string }> = {
  file:        { label: 'ARQ', color: 'var(--color-neutral-600)',  bg: 'var(--color-neutral-200)' },
  image:       { label: 'IMG', color: 'var(--color-info-500)',     bg: 'var(--color-info-100)' },
  pdf:         { label: 'PDF', color: 'var(--color-error-500)',    bg: 'var(--color-error-100)' },
  spreadsheet: { label: 'XLS', color: 'var(--color-success-500)',  bg: 'var(--color-success-100)' },
  link:        { label: 'URL', color: 'var(--color-warning-500)',  bg: 'var(--color-warning-100)' },
  rich_text:   { label: 'TXT', color: 'var(--color-brand-accent)', bg: 'color-mix(in oklab, var(--color-brand-accent) 14%, white)' },
};

type Asset = {
  id: string;
  asset_type: string;
  storage_path: string | null;
  external_url: string | null;
  created_at: string;
};

/* ── helpers ─────────────────────────────────────────────── */

/** Extrai nome legível do storage_path (remove prefixo de timestamp). */
function extractFileName(storagePath: string): string {
  const parts = storagePath.split('/');
  const raw = parts[parts.length - 1] ?? storagePath;
  // Padrão: "1713272400000_nome-do-arquivo.pdf" → "nome-do-arquivo.pdf"
  return raw.replace(/^\d{10,}_/, '');
}

/** Extrai domínio amigável de uma URL externa. */
function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/* ── componente de linha individual de asset ────────────────── */

function AssetRow({ asset }: { asset: Asset }) {
  const [loading, setLoading] = useState(false);
  const meta = assetMeta[asset.asset_type] ?? assetMeta.file!;

  const isLink = !!asset.external_url && !asset.storage_path;
  const displayName = asset.storage_path
    ? extractFileName(asset.storage_path)
    : asset.external_url
      ? extractDomain(asset.external_url)
      : 'Arquivo';

  async function handleOpen() {
    if (isLink && asset.external_url) {
      window.open(asset.external_url, '_blank', 'noopener');
      return;
    }

    if (!asset.storage_path) return;

    setLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.storage
        .from('project-files')
        .createSignedUrl(asset.storage_path, 3600);
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] px-3 py-2.5">
      {/* Badge de tipo */}
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
        style={{ backgroundColor: meta.bg, color: meta.color }}
      >
        <span className="text-[9px] font-bold">{meta.label}</span>
      </div>

      {/* Nome do arquivo */}
      <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--color-text-primary)]">
        {displayName}
      </span>

      {/* Botão abrir */}
      <button
        onClick={handleOpen}
        disabled={loading}
        className="shrink-0 text-[12px] font-medium text-[var(--color-brand-accent)] hover:underline disabled:opacity-50"
      >
        {loading ? 'Abrindo...' : 'Abrir'}
      </button>
    </div>
  );
}

/* ── painel de assets ───────────────────────────────────────── */

type AssetPanelProps =
  | { type: 'delivery'; itemId: string; projectId: string }
  | { type: 'shopping'; itemId: string; projectId: string }
  | { type: 'image'; itemId: string; projectId: string };

export function AssetPanel(props: AssetPanelProps) {
  const { type, itemId, projectId } = props;

  const deliveryQuery = trpc.clientPortal.clientDeliveryAssets.useQuery(
    { deliveryItemId: itemId, projectId },
    { enabled: type === 'delivery' },
  );

  const shoppingQuery = trpc.clientPortal.clientShoppingAssets.useQuery(
    { shoppingItemId: itemId, projectId },
    { enabled: type === 'shopping' },
  );

  const imageQuery = trpc.clientPortal.clientImageAssets.useQuery(
    { imageItemId: itemId, projectId },
    { enabled: type === 'image' },
  );

  const query =
    type === 'delivery' ? deliveryQuery :
    type === 'shopping' ? shoppingQuery :
    imageQuery;

  const assets = (query.data ?? []) as Asset[];

  return (
    <div className="flex flex-col gap-2 border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3">
      {/* Carregando */}
      {query.isLoading && (
        <div className="flex items-center gap-2 py-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-border-strong)] border-t-transparent" />
          <span className="text-[12px] text-[var(--color-text-tertiary)]">Carregando arquivos...</span>
        </div>
      )}

      {/* Sem assets */}
      {!query.isLoading && assets.length === 0 && (
        <p className="py-2 text-[12px] text-[var(--color-text-tertiary)]">
          Nenhum arquivo anexado.
        </p>
      )}

      {/* Lista de assets */}
      {assets.map((asset) => (
        <AssetRow key={asset.id} asset={asset} />
      ))}
    </div>
  );
}
