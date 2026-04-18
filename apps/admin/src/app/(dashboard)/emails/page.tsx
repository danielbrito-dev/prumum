'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

// ── Constantes ──────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, { tone: 'success' | 'warning' | 'neutral' | 'error' | 'info'; label: string }> = {
  trial: { tone: 'neutral', label: 'Trial' },
  active: { tone: 'success', label: 'Ativo' },
  inactive: { tone: 'neutral', label: 'Inativo' },
  suspended: { tone: 'warning', label: 'Suspenso' },
  cancelled: { tone: 'error', label: 'Cancelado' },
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'trial', label: 'Trial' },
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'suspended', label: 'Suspenso' },
  { value: 'cancelled', label: 'Cancelado' },
];

const MONTH_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: '1', label: 'Janeiro' },
  { value: '2', label: 'Fevereiro' },
  { value: '3', label: 'Março' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Maio' },
  { value: '6', label: 'Junho' },
  { value: '7', label: 'Julho' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
];

type TemplateId = 'birthday' | 'welcome' | 'tips_portal' | 'tips_deliveries' | 'tips_journal' | 'newsletter' | 'custom' | 'ambassador_invite' | 'ambassador_tips';

const TEMPLATE_OPTIONS: { value: TemplateId; label: string; description: string }[] = [
  { value: 'birthday', label: 'Aniversário 🎂', description: 'Mensagem calorosa de aniversário para a empresa.' },
  { value: 'welcome', label: 'Boas-vindas', description: 'Email de boas-vindas para novas empresas com introdução à plataforma.' },
  { value: 'tips_portal', label: 'Dica: Portal do cliente', description: 'Ensina como convidar clientes para o portal.' },
  { value: 'tips_deliveries', label: 'Dica: Entregas de projeto', description: 'Explica o sistema de entregas, categorias e upload de arquivos.' },
  { value: 'tips_journal', label: 'Dica: Diário de decisões', description: 'Apresenta o diário para registrar decisões e alinhamentos.' },
  { value: 'ambassador_invite', label: '⭐ Embaixador: Convite', description: 'Apresenta o programa de embaixadores, explica como funciona e envia o cupom exclusivo.' },
  { value: 'ambassador_tips', label: '⭐ Embaixador: Dicas', description: 'Dicas para o embaixador ganhar mais indicando — com o cupom incluído.' },
  { value: 'newsletter', label: 'Newsletter', description: 'Template de novidades com conteúdo personalizado.' },
  { value: 'custom', label: 'Personalizado', description: 'Email com assunto e conteúdo totalmente customizados.' },
];

function formatDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatBirthday(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

// ── Componente principal ────────────────────────────────────────────

type Owner = {
  companyId: string;
  companyName: string;
  companyStatus: string;
  companyCreatedAt: string;
  userId: string;
  userName: string | null;
  userEmail: string;
  userBirthday: string | null;
};

export default function EmailsPage() {
  // Template
  const [templateId, setTemplateId] = useState<TemplateId>('welcome');
  const [customSubject, setCustomSubject] = useState('');
  const [customContent, setCustomContent] = useState('');

  // Filtros
  const [statusFilter, setStatusFilter] = useState('');
  const [birthdayMonth, setBirthdayMonth] = useState('');
  const [search, setSearch] = useState('');

  // Seleção
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal de confirmação
  const [showConfirm, setShowConfirm] = useState(false);

  // Resultado
  const [result, setResult] = useState<{ sent: number; failed: number; total: number } | null>(null);

  const { data: owners, isLoading } = trpc.adminEmails.listOwners.useQuery({
    status: (statusFilter || undefined) as 'trial' | 'active' | 'inactive' | 'suspended' | 'cancelled' | undefined,
    birthdayMonth: birthdayMonth ? Number(birthdayMonth) : undefined,
    search: search.trim() || undefined,
  });

  const sendEmails = trpc.adminEmails.send.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setShowConfirm(false);
      setSelectedIds(new Set());
    },
    onError: () => {
      setShowConfirm(false);
    },
  });

  const items = (owners ?? []) as unknown as Owner[];

  // Limpar seleção quando filtros mudam
  useEffect(() => {
    setSelectedIds(new Set());
  }, [statusFilter, birthdayMonth, search]);

  // Template info
  const selectedTemplate = TEMPLATE_OPTIONS.find((t) => t.value === templateId)!;
  const showCustomFields = templateId === 'custom' || templateId === 'newsletter';

  // Seleção helpers
  const allSelected = items.length > 0 && items.every((o) => selectedIds.has(o.companyId));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((o) => o.companyId)));
    }
  }

  function toggleOne(companyId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(companyId)) next.delete(companyId);
      else next.add(companyId);
      return next;
    });
  }

  function handleSend() {
    setResult(null);
    sendEmails.mutate({
      recipientIds: Array.from(selectedIds),
      templateId,
      customSubject: customSubject || undefined,
      customContent: customContent || undefined,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header>
        <div className="mb-3 h-[3px] w-8 rounded-full bg-[var(--color-brand-accent)]" />
        <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Emails
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
          Envie emails em massa para owners das empresas cadastradas.
        </p>
      </header>

      {/* Template selector + preview */}
      <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
        <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">Template</h2>

        <div className="flex flex-wrap gap-3">
          <div style={{ width: '260px' }}>
            <Select
              value={templateId}
              onChange={(v) => setTemplateId(v as TemplateId)}
              options={TEMPLATE_OPTIONS.map((t) => ({ value: t.value, label: t.label }))}
              placeholder="Selecionar template"
            />
          </div>
        </div>

        {/* Preview card */}
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
          <div className="flex items-start gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
              style={{ backgroundColor: '#fdf0ec', color: '#c46a4a' }}
            >
              <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
                <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
                <path d="M2 6l8 5 8-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] font-medium text-[var(--color-text-primary)]">
                {selectedTemplate.label}
              </span>
              <span className="text-[13px] text-[var(--color-text-secondary)]">
                {selectedTemplate.description}
              </span>
            </div>
          </div>
        </div>

        {/* Custom fields */}
        {showCustomFields && (
          <div className="flex flex-col gap-3">
            {templateId === 'custom' && (
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]">Assunto</label>
                <Input
                  placeholder="Assunto do email…"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]">Conteúdo</label>
              <textarea
                placeholder="Escreva o conteúdo do email… (cada linha vira um parágrafo)"
                value={customContent}
                onChange={(e) => setCustomContent(e.target.value)}
                rows={5}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-strong)] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-3">
        <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">Destinatários</h2>
        <div className="flex flex-wrap gap-3">
          <div style={{ width: '160px' }}>
            <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} placeholder="Status" />
          </div>
          <div style={{ width: '180px' }}>
            <Select value={birthdayMonth} onChange={setBirthdayMonth} options={MONTH_OPTIONS} placeholder="Aniversário" />
          </div>
          <div className="flex-1" style={{ minWidth: '200px', maxWidth: '360px' }}>
            <Input placeholder="Buscar por nome…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && items.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum destinatário encontrado.</p>
        </div>
      )}

      {/* Lista de destinatários */}
      {!isLoading && items.length > 0 && (
        <div className="flex flex-col gap-2">
          {/* Header com selecionar todos */}
          <div className="flex items-center gap-3 px-4 py-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
              />
              <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                {allSelected ? 'Desmarcar todos' : 'Selecionar todos'}
              </span>
            </label>
            {selectedIds.size > 0 && (
              <span className="text-[12px] text-[var(--color-text-tertiary)]">
                {selectedIds.size} selecionado{selectedIds.size !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Rows */}
          {items.map((owner) => {
            const badge = STATUS_BADGE[owner.companyStatus] ?? STATUS_BADGE.trial!;
            const checked = selectedIds.has(owner.companyId);

            return (
              <label
                key={owner.companyId}
                className="flex cursor-pointer items-center gap-4 rounded-[var(--radius-md)] border bg-[var(--color-bg-surface)] px-4 py-3 transition-all hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                style={{
                  borderColor: checked ? 'var(--color-brand-accent)' : 'var(--color-border-default)',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleOne(owner.companyId)}
                  className="h-4 w-4 shrink-0 rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                />

                <div className="flex min-w-0 flex-1 items-center gap-4">
                  {/* Company + owner */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">
                      {owner.companyName}
                    </span>
                    <span className="truncate text-[12px] text-[var(--color-text-tertiary)]">
                      {owner.userName ?? '—'} &middot; {owner.userEmail}
                    </span>
                  </div>

                  {/* Birthday */}
                  <span className="hidden shrink-0 text-[12px] text-[var(--color-text-tertiary)] sm:block" style={{ width: '70px' }}>
                    {formatBirthday(owner.userBirthday)}
                  </span>

                  {/* Status */}
                  <div className="shrink-0">
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      )}

      {/* Result message */}
      {result && (
        <div
          className="rounded-[var(--radius-md)] border px-4 py-3 text-[14px]"
          style={{
            borderColor: result.failed > 0 ? 'var(--color-warning-200)' : 'var(--color-success-200)',
            backgroundColor: result.failed > 0 ? 'var(--color-warning-50)' : 'var(--color-success-50)',
            color: result.failed > 0 ? 'var(--color-warning-700)' : 'var(--color-success-700)',
          }}
        >
          {result.sent} email{result.sent !== 1 ? 's' : ''} enviado{result.sent !== 1 ? 's' : ''}
          {result.failed > 0 && `, ${result.failed} falharam`}.
        </div>
      )}

      {/* Send button */}
      {!isLoading && items.length > 0 && (
        <div className="flex items-center gap-3">
          <Button
            onClick={() => {
              setResult(null);
              setShowConfirm(true);
            }}
            disabled={selectedIds.size === 0 || sendEmails.isPending}
          >
            {sendEmails.isPending
              ? 'Enviando…'
              : `Enviar para ${selectedIds.size} destinatário${selectedIds.size !== 1 ? 's' : ''}`}
          </Button>
        </div>
      )}

      {/* Confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="mx-4 w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]">
            <h3 className="text-[16px] font-semibold text-[var(--color-text-primary)]">Confirmar envio</h3>
            <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
              Tem certeza que deseja enviar o template{' '}
              <strong className="text-[var(--color-text-primary)]">{selectedTemplate.label}</strong>{' '}
              para <strong className="text-[var(--color-text-primary)]">{selectedIds.size}</strong>{' '}
              destinatário{selectedIds.size !== 1 ? 's' : ''}?
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-[13px] font-medium text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-border-strong)]"
              >
                Cancelar
              </button>
              <Button onClick={handleSend} disabled={sendEmails.isPending}>
                {sendEmails.isPending ? 'Enviando…' : 'Confirmar envio'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
