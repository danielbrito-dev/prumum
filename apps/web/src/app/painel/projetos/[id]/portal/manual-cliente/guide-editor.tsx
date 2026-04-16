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
  title: string;
  description: string;
}

export function GuideEditor({ companyId, projectId, guideType, title, description }: GuideEditorProps) {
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

  // Pre-fill fields on first load when data arrives
  useEffect(() => {
    if (initializedRef.current) return;
    if (!guideQuery.data) return;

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
    onError: (err) => {
      setError(err.message || 'Não foi possível salvar. Tente novamente.');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (guideTitle.trim().length < 2) {
      setError('O título deve ter ao menos 2 caracteres.');
      return;
    }

    upsertGuide.mutate({
      companyId,
      projectId,
      guideType,
      title: guideTitle.trim(),
      content: content.trim(),
      visibility,
    });
  }

  const loading = upsertGuide.isPending;

  if (guideQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        {Array.from({ length: 3 }).map((_, i) => (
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
      {/* Título */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="guide-title">Título</Label>
        <Input
          id="guide-title"
          name="guide-title"
          type="text"
          placeholder={title}
          autoFocus
          required
          value={guideTitle}
          onChange={(e) => setGuideTitle(e.target.value)}
        />
      </div>

      {/* Conteúdo */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="guide-content">Conteúdo</Label>
        <textarea
          id="guide-content"
          name="guide-content"
          rows={12}
          placeholder={description}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-[15px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-placeholder)] transition-colors focus:border-[var(--color-brand-primary)] focus:outline-none resize-none"
        />
      </div>

      {/* Visibilidade */}
      <div className="flex flex-col gap-2">
        <Label>Visibilidade</Label>
        <VisibilityToggle value={visibility} onChange={setVisibility} />
      </div>

      {/* Inline error */}
      {error && (
        <p role="alert" className="text-[13px] text-[var(--color-text-error)]">
          {error}
        </p>
      )}

      {/* Footer actions */}
      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando…' : 'Salvar'}
        </Button>
        {savedMessage && (
          <span className="text-[13px] text-[var(--color-text-success)] transition-opacity duration-500">
            Salvo!
          </span>
        )}
      </div>
    </form>
  );
}
