'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { VisibilityToggle } from '@/components/portal/visibility-toggle';

type Visibility = 'internal' | 'client';

interface GuideEditorProps {
  companyId: string;
  projectId: string;
  guideType: 'client_manual' | 'construction_manual';
  placeholderTitle: string;
  placeholderContent: string;
}

export function GuideEditor({ companyId, projectId, guideType, placeholderTitle, placeholderContent }: GuideEditorProps) {
  const [guideTitle, setGuideTitle] = useState('');
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('client');
  const [savedMessage, setSavedMessage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  const guideQuery = trpc.portalGuides.get.useQuery(
    { projectId, companyId, guideType },
    { enabled: !!companyId },
  );

  useEffect(() => {
    if (initializedRef.current || !guideQuery.data) return;
    initializedRef.current = true;
    setGuideTitle(guideQuery.data.title ?? '');
    setContent(guideQuery.data.content ?? '');
    setVisibility((guideQuery.data.visibility as Visibility) ?? 'client');
  }, [guideQuery.data]);

  const upsertGuide = trpc.portalGuides.upsert.useMutation({
    onSuccess: () => {
      setError(null);
      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 2000);
    },
    onError: (err) => setError(err.message || 'Não foi possível salvar. Tente novamente.'),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (guideTitle.trim().length < 2) { setError('O título deve ter ao menos 2 caracteres.'); return; }
    upsertGuide.mutate({ companyId, projectId, guideType, title: guideTitle.trim(), content: content.trim(), visibility });
  }

  if (guideQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="h-4 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
            <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="guide-title">Título *</Label>
        <Input
          id="guide-title"
          placeholder={placeholderTitle}
          autoFocus
          required
          value={guideTitle}
          onChange={(e) => setGuideTitle(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="guide-content">Conteúdo</Label>
        <textarea
          id="guide-content"
          rows={14}
          placeholder={placeholderContent}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.7] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Visibilidade</Label>
        <VisibilityToggle value={visibility} onChange={setVisibility} />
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
        <Button type="submit" disabled={upsertGuide.isPending}>
          {upsertGuide.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
        {savedMessage && (
          <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-text-success)]">
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
              <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Salvo!
          </span>
        )}
      </div>
    </form>
  );
}
