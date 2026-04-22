'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Button } from '@prumum/ui';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const BUCKET = 'project-files';
const MAX_SIZE_MB = 50;

export interface QueuedFile {
  file: File;
  id: string;
  preview?: string;
}

export interface FileUploadHandle {
  /** Retorna quantidade de arquivos na fila. */
  getPendingCount(): number;
  /** Sobe todos os arquivos da fila. Retorna array de paths que subiram com sucesso. */
  uploadAll(): Promise<string[]>;
  /** Limpa a fila (sem fazer upload). */
  clearQueue(): void;
  /** Remove arquivos já subidos do storage (rollback). */
  rollback(paths: string[]): Promise<void>;
}

interface FileUploadProps {
  storagePath: string;
  accept?: string;
  disabled?: boolean;
  /** Chamado toda vez que a fila muda — pra o pai saber se tem pendentes. */
  onPendingChange?: (count: number) => void;
}

export const FileUpload = forwardRef<FileUploadHandle, FileUploadProps>(
  function FileUpload({ storagePath, accept, disabled, onPendingChange }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [queue, setQueue] = useState<QueuedFile[]>([]);
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    function updateQueue(newQueue: QueuedFile[]) {
      setQueue(newQueue);
      onPendingChange?.(newQueue.length);
    }

    function addFiles(files: FileList | null) {
      if (!files) return;
      setError(null);

      const newItems: QueuedFile[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          setError(`"${file.name}" excede ${MAX_SIZE_MB}MB e foi ignorado.`);
          continue;
        }
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const isImage = file.type.startsWith('image/');
        newItems.push({
          file,
          id,
          preview: isImage ? URL.createObjectURL(file) : undefined,
        });
      }

      updateQueue([...queue, ...newItems]);
      if (inputRef.current) inputRef.current.value = '';
    }

    function removeFromQueue(id: string) {
      const item = queue.find((q) => q.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      updateQueue(queue.filter((q) => q.id !== id));
    }

    async function uploadAll(): Promise<string[]> {
      if (queue.length === 0) return [];
      setError(null);
      setUploading(true);

      const supabase = createBrowserSupabase();
      const uploaded: string[] = [];
      const failed: string[] = [];

      for (let i = 0; i < queue.length; i++) {
        const item = queue[i]!;
        setUploadProgress(`Enviando ${i + 1} de ${queue.length}: ${item.file.name}`);

        const timestamp = Date.now();
        const safeName = item.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fullPath = `${storagePath}/${timestamp}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(fullPath, item.file, { cacheControl: '3600', upsert: false });

        if (uploadError) {
          // eslint-disable-next-line no-console
          console.error('[file-upload]', item.file.name, uploadError);
          failed.push(item.file.name);
        } else {
          uploaded.push(fullPath);
        }
      }

      // Limpa fila
      queue.forEach((q) => { if (q.preview) URL.revokeObjectURL(q.preview); });
      updateQueue([]);

      if (failed.length > 0) {
        setError(`Falha ao enviar: ${failed.join(', ')}`);
      }

      setUploading(false);
      setUploadProgress(null);

      return uploaded;
    }

    async function rollback(paths: string[]) {
      if (paths.length === 0) return;
      const supabase = createBrowserSupabase();
      await supabase.storage.from(BUCKET).remove(paths);
    }

    function clearQueue() {
      queue.forEach((q) => { if (q.preview) URL.revokeObjectURL(q.preview); });
      updateQueue([]);
    }

    useImperativeHandle(ref, () => ({
      getPendingCount: () => queue.length,
      uploadAll,
      clearQueue,
      rollback,
    }));

    function formatSize(bytes: number): string {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    return (
      <div className="flex flex-col gap-4">
        {/* Drop zone */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); }
          }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border-2 border-dashed px-6 py-6 text-center transition-colors ${
            dragging
              ? 'border-[var(--color-brand-primary)] bg-[color-mix(in_oklab,var(--color-brand-primary)_5%,white)]'
              : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] hover:border-[var(--color-border-strong)]'
          } ${disabled || uploading ? 'pointer-events-none opacity-60' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
            disabled={disabled || uploading}
          />
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-bg-surface)] text-[var(--color-text-tertiary)]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path d="M12 16V4M12 4l-4 4M12 4l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20 16v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Clique ou arraste arquivos
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
              Máximo {MAX_SIZE_MB}MB por arquivo · Múltiplos permitidos
            </p>
          </div>
        </div>

        {/* Fila */}
        {queue.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
              {queue.length} arquivo{queue.length !== 1 ? 's' : ''} na fila
            </p>
            <div className="divide-y divide-[var(--color-border-default)] rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
              {queue.map((item) => (
                <div key={item.id} className="flex items-center gap-3 px-3 py-2.5">
                  {item.preview ? (
                    <img
                      src={item.preview}
                      alt={item.file.name}
                      className="h-9 w-9 shrink-0 rounded-[var(--radius-sm)] object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-tertiary)]">
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                        <path d="M4 1h5.5L13 4.5V15H4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                        <path d="M9 1v4h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[var(--color-text-primary)]">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-tertiary)]">
                      {formatSize(item.file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromQueue(item.id)}
                    disabled={uploading}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                    title="Remover da fila"
                  >
                    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                      <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Progresso */}
        {uploading && uploadProgress && (
          <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-secondary)]">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin text-[var(--color-brand-primary)]" fill="none">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.6" />
              <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            {uploadProgress}
          </div>
        )}

        {error && (
          <p className="text-[12.5px] text-[var(--color-text-error)]">{error}</p>
        )}
      </div>
    );
  },
);
