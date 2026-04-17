'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { GuideEditor } from './guide-editor';

export default function ManualClientePage() {
  const { id } = useParams<{ id: string }>();
  const { data: companies, isLoading } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Manual do cliente</span>
          </nav>
          <Link href={`/painel/projetos/${id}`} className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]">
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true"><path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className="hidden sm:inline">Voltar ao projeto</span>
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      <Reveal delay={40}>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Manual do cliente</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
            Manual do cliente
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Orientações para o cliente sobre como usar o portal, acessar materiais e interagir com o escritório.
          </p>
        </header>
      </Reveal>

      <Reveal delay={60}>
        <div className="max-w-[640px]">
          {isLoading && (
            <div className="flex flex-col gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="h-4 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                  <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && !companyId && (
            <p className="text-[13px] text-[var(--color-text-error)]">Nenhuma empresa encontrada.</p>
          )}

          {!isLoading && companyId && (
            <GuideEditor
              companyId={companyId}
              projectId={id}
              guideType="client_manual"
              placeholderTitle="Manual do cliente"
              placeholderContent="Escreva aqui as orientações para o cliente sobre como usar o portal, acessar materiais e interagir com o escritório…"
            />
          )}
        </div>
      </Reveal>
    </div>
  );
}
