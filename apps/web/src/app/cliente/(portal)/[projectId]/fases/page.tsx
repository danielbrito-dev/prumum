'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── constants ──────────────────────────────────────────── */

const SECTION_COLOR = 'var(--color-chip-success-fg)';
const SECTION_TINT = 'var(--color-chip-success-bg)';

/* ── helpers ─────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function daysUntil(deadline: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

const statusMeta: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'A fazer', color: 'var(--color-text-tertiary)', bg: 'var(--color-neutral-100)' },
  in_progress: { label: 'Em andamento', color: 'var(--color-info-700)', bg: 'var(--color-info-100)' },
  done: { label: 'Concluído', color: 'var(--color-success-700)', bg: 'var(--color-success-100)' },
};

/* ── types ───────────────────────────────────────────────── */

type Stage = {
  id: string;
  project_id: string;
  name: string;
  order_index: number;
  status: string;
  due_at: string | null;
  completed_at: string | null;
  approval_status: string | null;
  approval_deadline: string | null;
  approved_at: string | null;
};

/* ── page ────────────────────────────────────────────────── */

export default function ClienteFasesPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.clientPortal.listStages.useQuery({ projectId });

  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [revisingStage, setRevisingStage] = useState<Stage | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const approveMutation = trpc.clientPortal.approveStage.useMutation({
    onSuccess: async () => {
      await utils.clientPortal.listStages.invalidate({ projectId });
      setApprovingId(null);
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(err.message || 'Erro ao aprovar fase.');
    },
    onSettled: () => setSubmitting(false),
  });

  const revisionMutation = trpc.clientPortal.requestStageRevision.useMutation({
    onSuccess: async () => {
      await utils.clientPortal.listStages.invalidate({ projectId });
      setRevisingStage(null);
      setRevisionNotes('');
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(err.message || 'Erro ao solicitar revisão.');
    },
    onSettled: () => setSubmitting(false),
  });

  const stages = (data ?? []) as unknown as Stage[];

  async function handleConfirmApprove() {
    if (!approvingId) return;
    setSubmitting(true);
    setErrorMsg(null);
    approveMutation.mutate({ stageId: approvingId });
  }

  async function handleSubmitRevision() {
    if (!revisingStage) return;
    setSubmitting(true);
    setErrorMsg(null);
    revisionMutation.mutate({
      stageId: revisingStage.id,
      notes: revisionNotes.trim() || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-[720px]">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[12.5px] text-[var(--color-text-tertiary)]">
        <Link href={`/cliente/${projectId}`} className="transition-colors hover:text-[var(--color-text-primary)]">
          Projeto
        </Link>
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
          <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-[var(--color-text-secondary)]">Fases</span>
      </nav>

      {/* Header */}
      <header className="flex flex-col">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ backgroundColor: SECTION_COLOR }} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SECTION_COLOR }}>
            Fases
          </p>
        </div>
        <h1 className="mt-3 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Fases do projeto
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          Acompanhe o andamento e aprove cada etapa do projeto.
        </p>
      </header>

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5"
            >
              <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="mt-3 h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && stages.length === 0 && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ backgroundColor: SECTION_TINT }}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: SECTION_COLOR }}>
              <path d="M4 4h14l-3 4 3 4H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M4 4v18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhuma fase cadastrada ainda.
          </p>
          <p className="max-w-[360px] text-[13px] text-[var(--color-text-tertiary)]">
            Quando o escritório definir as fases do seu projeto, elas aparecerão aqui.
          </p>
        </div>
      )}

      {/* Lista de fases */}
      {!isLoading && stages.length > 0 && (
        <div className="mt-8 flex flex-col gap-3">
          {stages.map((stage, idx) => {
            const meta = statusMeta[stage.status] ?? statusMeta.pending!;
            const awaitingApproval = stage.status === 'done' && stage.approval_status === 'pending';
            const approved = stage.approval_status === 'approved';
            const revisionRequested = stage.approval_status === 'revision_requested';

            const borderLeftColor = awaitingApproval
              ? 'var(--color-warning-500)'
              : approved
              ? 'var(--color-success-500)'
              : revisionRequested
              ? 'var(--color-warning-700)'
              : 'transparent';

            return (
              <Reveal key={stage.id} delay={idx * 40}>
                <article
                  className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                  style={{ borderLeftWidth: '3px', borderLeftColor }}
                >
                  {/* Header card */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: SECTION_TINT, color: SECTION_COLOR }}
                        >
                          {stage.order_index}
                        </span>
                        <h3 className="truncate text-[16px] font-semibold text-[var(--color-text-primary)]">
                          {stage.name}
                        </h3>
                      </div>
                    </div>

                    {/* Status badge */}
                    <span
                      className="inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em]"
                      style={{ color: meta.color, backgroundColor: meta.bg }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  {/* Metadata row */}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--color-text-tertiary)]">
                    {stage.due_at && (
                      <span className="inline-flex items-center gap-1.5">
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                          <rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                          <path d="M2 6h12" stroke="currentColor" strokeWidth="1.3" />
                          <path d="M5 2v3M11 2v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                        </svg>
                        Entrega prevista: {formatDate(stage.due_at)}
                      </span>
                    )}
                    {stage.approval_deadline && (() => {
                      const d = daysUntil(stage.approval_deadline);
                      const deadlineColor =
                        d < 0 ? 'var(--color-error-700)' : d <= 3 ? 'var(--color-warning-700)' : 'var(--color-text-tertiary)';
                      return (
                        <span className="inline-flex items-center gap-1.5" style={{ color: deadlineColor }}>
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
                            <path d="M8 5v3l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Prazo: {formatDate(stage.approval_deadline)}
                          {d >= 0
                            ? d === 0
                              ? ' (hoje)'
                              : ` (faltam ${d} ${d === 1 ? 'dia' : 'dias'})`
                            : ` (atrasado ${Math.abs(d)} ${Math.abs(d) === 1 ? 'dia' : 'dias'})`}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Approval state */}
                  {awaitingApproval && (
                    <div
                      className="mt-4 rounded-[var(--radius-md)] p-4"
                      style={{
                        backgroundColor: 'var(--color-warning-100)',
                        borderLeft: '3px solid var(--color-warning-500)',
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <svg
                          viewBox="0 0 20 20"
                          className="h-5 w-5 shrink-0"
                          fill="none"
                          style={{ color: 'var(--color-warning-700)' }}
                        >
                          <path
                            d="M10 1.5L18.5 17H1.5L10 1.5z"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                          <path d="M10 7v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                          <circle cx="10" cy="14" r="0.8" fill="currentColor" />
                        </svg>
                        <div className="flex-1">
                          <p className="text-[13.5px] font-semibold" style={{ color: 'var(--color-warning-700)' }}>
                            Aguardando sua aprovação
                          </p>
                          <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                            Revise esta fase e aprove — ou solicite ajustes se necessário.
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => setApprovingId(stage.id)}
                          disabled={submitting}
                          style={{
                            backgroundColor: 'var(--color-success-500)',
                            color: 'var(--color-text-inverse)',
                          }}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                            <path
                              d="M3 8l3.5 3.5L13 4.5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Aprovar
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setRevisingStage(stage);
                            setRevisionNotes('');
                          }}
                          disabled={submitting}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                            <path
                              d="M12 3l1.5 1.5-8 8L3 13.5l1-2.5 8-8z"
                              stroke="currentColor"
                              strokeWidth="1.4"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Solicitar revisão
                        </Button>
                      </div>
                    </div>
                  )}

                  {approved && stage.approved_at && (
                    <div className="mt-4 flex items-start gap-2.5">
                      <div
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: 'var(--color-success-500)' }}
                      >
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: '#fff' }}>
                          <path
                            d="M3 8l3.5 3.5L13 4.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold" style={{ color: 'var(--color-success-700)' }}>
                          Aprovado em {formatDate(stage.approved_at)}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[var(--color-text-tertiary)]">
                          Esta fase foi aceita e seguirá para as próximas etapas.
                        </p>
                      </div>
                    </div>
                  )}

                  {revisionRequested && (
                    <div
                      className="mt-4 rounded-[var(--radius-md)] p-4"
                      style={{
                        backgroundColor: 'var(--color-warning-100)',
                        borderLeft: '3px solid var(--color-warning-700)',
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <svg
                          viewBox="0 0 20 20"
                          className="h-5 w-5 shrink-0"
                          fill="none"
                          style={{ color: 'var(--color-warning-700)' }}
                        >
                          <path d="M3 10l4-4v3h10v2H7v3l-4-4z" fill="currentColor" />
                        </svg>
                        <div>
                          <p className="text-[13.5px] font-semibold" style={{ color: 'var(--color-warning-700)' }}>
                            Revisão solicitada
                          </p>
                          <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                            O escritório foi avisado e fará os ajustes necessários.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Modal: confirmação de aprovação */}
      {approvingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/25 backdrop-blur-sm"
            onClick={() => !submitting && setApprovingId(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-title"
            className="relative w-full max-w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--color-success-100)' }}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" style={{ color: 'var(--color-success-700)' }}>
                  <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex-1">
                <h2 id="approve-title" className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Confirma a aprovação desta fase?
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Ao aprovar, o escritório é notificado e a fase segue para as próximas etapas.
                </p>
              </div>
            </div>

            {errorMsg && (
              <p className="mt-4 text-[13px]" style={{ color: 'var(--color-error-700)' }}>
                {errorMsg}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setApprovingId(null)} disabled={submitting}>
                Cancelar
              </Button>
              <Button
                onClick={handleConfirmApprove}
                disabled={submitting}
                style={{ backgroundColor: 'var(--color-success-500)', color: 'var(--color-text-inverse)' }}
              >
                {submitting ? 'Aprovando…' : 'Confirmar aprovação'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: solicitação de revisão */}
      {revisingStage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/25 backdrop-blur-sm"
            onClick={() => !submitting && setRevisingStage(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="revision-title"
            className="relative w-full max-w-[520px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--color-warning-100)' }}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" style={{ color: 'var(--color-warning-700)' }}>
                  <path d="M17 3l4 4-11 11H6v-4L17 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex-1">
                <h2 id="revision-title" className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Solicitar revisão
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Descreva brevemente o que precisa ser ajustado em <strong className="text-[var(--color-text-primary)]">{revisingStage.name}</strong>. O escritório receberá seu pedido.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="revision-notes" className="mb-1.5 block text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                Observações (opcional)
              </label>
              <textarea
                id="revision-notes"
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Ex: a planta baixa do quarto precisa ter a janela maior."
                className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
              />
              <p className="mt-1 text-[11.5px] text-[var(--color-text-tertiary)]">
                {revisionNotes.length}/1000
              </p>
            </div>

            {errorMsg && (
              <p className="mt-3 text-[13px]" style={{ color: 'var(--color-error-700)' }}>
                {errorMsg}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRevisingStage(null)} disabled={submitting}>
                Cancelar
              </Button>
              <Button onClick={handleSubmitRevision} disabled={submitting}>
                {submitting ? 'Enviando…' : 'Enviar solicitação'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
