'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge, Button, Input, Label, Select, Tabs } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { AddressFields, EMPTY_ADDRESS, type AddressData } from '@/components/forms/address-fields';
import { createBrowserSupabase } from '@/lib/supabase/browser';

/* ── ícones ──────────────────────────────────────────────── */

function FormIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
      <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 5.5h6M5 8h4M5 10.5h5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
      <path d="M8 1.5C5.5 1.5 3.5 3.5 3.5 6c0 3.5 4.5 8.5 4.5 8.5s4.5-5 4.5-8.5c0-2.5-2-4.5-4.5-4.5Z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function CreditCardIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
      <rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
      <path d="M1.5 6.5h13" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4.5 9.5h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

function ContractIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
      <path d="M10 1H4a1.5 1.5 0 0 0-1.5 1.5v11A1.5 1.5 0 0 0 4 15h8a1.5 1.5 0 0 0 1.5-1.5V4.5L10 1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M10 1v4h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 8h4M6 10.5h2.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/* ── helpers ──────────────────────────────────────────────── */

const tabs = [
  { id: 'dados', label: 'Dados', icon: <FormIcon /> },
  { id: 'endereco', label: 'Endereço', icon: <MapIcon /> },
  { id: 'financeiro', label: 'Financeiro', icon: <CreditCardIcon /> },
  { id: 'contratos', label: 'Contratos', icon: <ContractIcon /> },
];

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

const billingTypeLabels: Record<string, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Cartão de crédito',
};

const PLAN_CARDS: { key: 'starter' | 'pro' | 'enterprise'; label: string; price: number; projectsLabel: string; clientsLabel: string }[] = [
  { key: 'starter', label: 'Starter', price: 99, projectsLabel: '3 projetos ativos', clientsLabel: 'Clientes ilimitados' },
  { key: 'pro', label: 'Pro', price: 249, projectsLabel: '6 projetos ativos', clientsLabel: 'Clientes ilimitados' },
  { key: 'enterprise', label: 'Enterprise', price: 500, projectsLabel: 'Projetos ilimitados', clientsLabel: 'Clientes ilimitados' },
];

function paymentStatusBadge(status: string) {
  switch (status) {
    case 'CONFIRMED':
    case 'RECEIVED':
      return <Badge tone="success">Pago</Badge>;
    case 'PENDING':
      return <Badge tone="warning">Pendente</Badge>;
    case 'OVERDUE':
      return <Badge tone="error">Vencido</Badge>;
    case 'REFUNDED':
      return <Badge tone="info">Devolvido</Badge>;
    default:
      return <Badge tone="neutral">{status}</Badge>;
  }
}

/* ── componentes de feedback ─────────────────────────────── */

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-100)] p-4">
      <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-700)]" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <p className="text-[13px] leading-[1.5] text-[var(--color-error-700)]">{message}</p>
    </div>
  );
}

function SaveBar({ saving, saved }: { saving: boolean; saved: boolean }) {
  return (
    <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
      <Button type="submit" disabled={saving}>
        {saving ? 'Salvando...' : 'Salvar alterações'}
      </Button>
      {saved && (
        <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-text-success)]">
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
            <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Salvo!
        </span>
      )}
    </div>
  );
}

/* ── page ────────────────────────────────────────────────── */

export default function ConfiguracoesPage() {
  const [activeTab, setActiveTab] = useState('dados');

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: company, isLoading: loadingCompany } = trpc.companies.get.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: subscription, isLoading: loadingSub } = trpc.billing.getSubscription.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: payments, isLoading: loadingPayments } = trpc.billing.listPayments.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: planInfo } = trpc.billing.getPlanInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: ambassadorInfo } = trpc.coupons.getAmbassadorInfo.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: couponUsage } = trpc.coupons.getUsage.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: me } = trpc.auth.me.useQuery();

  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const isOwner = myMembership?.role === 'owner';

  /* ── estado do formulário — dados ──────────────────────── */

  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [defaultProjectDurationDays, setDefaultProjectDurationDays] = useState('');
  const [notifyClient, setNotifyClient] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dadosError, setDadosError] = useState<string | null>(null);
  const [dadosSaved, setDadosSaved] = useState(false);
  const [dadosInit, setDadosInit] = useState(false);

  /* ── estado do formulário — endereço ───────────────────── */

  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [enderecoError, setEnderecoError] = useState<string | null>(null);
  const [enderecoSaved, setEnderecoSaved] = useState(false);
  const [enderecoInit, setEnderecoInit] = useState(false);

  /* ── estado — financeiro ───────────────────────────────── */

  const [billingType, setBillingType] = useState<'PIX' | 'BOLETO' | 'CREDIT_CARD'>('PIX');
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>('starter');
  const [subError, setSubError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  /* ── pre-fill ──────────────────────────────────────────── */

  useEffect(() => {
    if (company && !dadosInit) {
      setName(company.name ?? '');
      setCnpj(company.cnpj ?? '');
      setEmail(company.email ?? '');
      setPhone(company.phone ?? '');
      setWebsite(company.website ?? '');
      setDefaultProjectDurationDays(
        company.default_project_duration_days != null ? String(company.default_project_duration_days) : '',
      );
      setNotifyClient(company.notify_client_on_new_item ?? false);
      setLogoUrl(company.logo_url ?? null);
      setDadosInit(true);
    }
  }, [company, dadosInit]);

  async function handleLogoUpload(file: File) {
    if (!companyId) return;
    if (file.size > 5 * 1024 * 1024) {
      setDadosError('A logo deve ter no máximo 5MB.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setDadosError('Selecione um arquivo de imagem.');
      return;
    }
    setUploadingLogo(true);
    setDadosError(null);
    try {
      const supabase = createBrowserSupabase();
      const ext = file.name.split('.').pop() ?? 'png';
      const path = `company-logos/${companyId}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('project-files')
        .upload(path, file, { cacheControl: '3600', upsert: true });
      if (uploadErr) {
        setDadosError('Falha ao enviar imagem.');
        return;
      }
      // Signed URL com longa duração (bucket não é público)
      const { data: signedData } = await supabase.storage
        .from('project-files')
        .createSignedUrl(path, 60 * 60 * 24 * 365); // 1 ano
      if (signedData?.signedUrl) {
        await updateCompany.mutateAsync({ companyId, logoUrl: signedData.signedUrl });
        setLogoUrl(signedData.signedUrl);
      }
    } catch {
      setDadosError('Erro ao atualizar logo.');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleLogoRemove() {
    if (!companyId) return;
    await updateCompany.mutateAsync({ companyId, logoUrl: null });
    setLogoUrl(null);
  }

  useEffect(() => {
    if (company && !enderecoInit) {
      setAddress({
        zip: company.address_zip ?? '',
        street: company.address_street ?? '',
        number: company.address_number ?? '',
        neighborhood: company.address_neighborhood ?? '',
        city: company.address_city ?? '',
        state: company.address_state ?? '',
      });
      setEnderecoInit(true);
    }
  }, [company, enderecoInit]);

  /* ── mutations ─────────────────────────────────────────── */

  const utils = trpc.useUtils();

  const updateCompany = trpc.companies.update.useMutation({
    onSuccess: () => {
      utils.companies.get.invalidate();
      utils.companies.listMine.invalidate();
    },
    onError: (err) => {
      setDadosError(err.message);
      setEnderecoError(err.message);
    },
  });

  const createSubscription = trpc.billing.createSubscription.useMutation({
    onSuccess: () => {
      setSubError(null);
      utils.billing.getSubscription.invalidate();
      utils.billing.listPayments.invalidate();
      utils.billing.getPlanInfo.invalidate();
      utils.companies.get.invalidate();
    },
    onError: (err) => setSubError(err.message),
  });

  const applyCoupon = trpc.coupons.applyCoupon.useMutation({
    onSuccess: () => {
      setCouponError(null);
      setCouponCode('');
      utils.coupons.getUsage.invalidate();
    },
    onError: (err) => setCouponError(err.message),
  });

  /* ── submit dados ──────────────────────────────────────── */

  function onSubmitDados(e: FormEvent) {
    e.preventDefault();
    setDadosError(null);
    if (!companyId) return;

    if (name.trim().length < 2) {
      setDadosError('O nome da empresa deve ter pelo menos 2 caracteres.');
      return;
    }

    const durationTrimmed = defaultProjectDurationDays.trim();
    let parsedDuration: number | null = null;
    if (durationTrimmed !== '') {
      const n = Number(durationTrimmed);
      if (!Number.isInteger(n) || n <= 0) {
        setDadosError('O prazo padrão do projeto deve ser um número inteiro positivo.');
        return;
      }
      parsedDuration = n;
    }

    updateCompany.mutate(
      {
        companyId,
        name: name.trim(),
        cnpj: cnpj.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        website: website.trim() || null,
        defaultProjectDurationDays: parsedDuration,
        notifyClientOnNewItem: notifyClient,
      },
      {
        onSuccess: () => {
          setDadosSaved(true);
          setTimeout(() => setDadosSaved(false), 2000);
        },
        onError: (err) => setDadosError(err.message),
      },
    );
  }

  /* ── submit endereço ───────────────────────────────────── */

  function onSubmitEndereco(e: FormEvent) {
    e.preventDefault();
    setEnderecoError(null);
    if (!companyId) return;

    updateCompany.mutate(
      {
        companyId,
        addressZip: address.zip.trim() || null,
        addressStreet: address.street.trim() || null,
        addressNumber: address.number.trim() || null,
        addressNeighborhood: address.neighborhood.trim() || null,
        addressCity: address.city.trim() || null,
        addressState: address.state.trim() || null,
      },
      {
        onSuccess: () => {
          setEnderecoSaved(true);
          setTimeout(() => setEnderecoSaved(false), 2000);
        },
        onError: (err) => setEnderecoError(err.message),
      },
    );
  }

  /* ── subscribe ─────────────────────────────────────────── */

  function onSubscribe(plan: 'starter' | 'pro' | 'enterprise') {
    if (!companyId) return;
    setSubError(null);
    setSelectedPlan(plan);
    createSubscription.mutate({ companyId, plan, billingType });
  }

  /* ── aplicar cupom ─────────────────────────────────────── */

  function onApplyCoupon() {
    if (!companyId || !couponCode.trim()) return;
    setCouponError(null);
    applyCoupon.mutate({ companyId, code: couponCode.trim() });
  }

  /* ── loading state ─────────────────────────────────────── */

  const isLoading = !companyId || loadingCompany;
  const savingDados = updateCompany.isPending;
  const savingEndereco = updateCompany.isPending;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <div className="h-3 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
        <div className="mt-4 flex flex-col gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="h-4 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
      {/* header */}
      <Reveal>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Configurações</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Configurações
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Dados cadastrais, endereço e assinatura da empresa.
          </p>
        </header>
      </Reveal>

      {/* aviso para não-owners */}
      {!isOwner && (
        <Reveal delay={40}>
          <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-tertiary)]" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <p className="text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
              Apenas o proprietário da empresa pode editar estas configurações.
            </p>
          </div>
        </Reveal>
      )}

      {/* tabs */}
      <Reveal delay={isOwner ? 40 : 80}>
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </Reveal>

      {/* ── TAB: DADOS ─────────────────────────────────────── */}
      {activeTab === 'dados' && (
        <Reveal delay={isOwner ? 80 : 120}>
          <form onSubmit={onSubmitDados} className="flex flex-col gap-6" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Nome da empresa *</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!isOwner}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="cnpj">CNPJ</Label>
              <Input
                id="cnpj"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                disabled={!isOwner}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!isOwner}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!isOwner}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                disabled={!isOwner}
                placeholder="https://..."
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="default-project-duration">Prazo padrão do projeto (dias)</Label>
              <Input
                id="default-project-duration"
                type="number"
                min={1}
                step={1}
                value={defaultProjectDurationDays}
                onChange={(e) => setDefaultProjectDurationDays(e.target.value)}
                disabled={!isOwner}
                placeholder="Ex: 180"
              />
              <p className="text-[12px] text-[var(--color-text-tertiary)]">
                Ao iniciar um projeto (mover de rascunho para ativo), o prazo final será calculado
                como a data de início mais esse número de dias.
              </p>
            </div>

            {/* Notificações */}
            <div className="border-t border-[var(--color-border-default)] pt-5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyClient}
                  onChange={(e) => setNotifyClient(e.target.checked)}
                  disabled={!isOwner}
                  className="h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                />
                <div>
                  <span className="text-[14px] font-medium text-[var(--color-text-primary)]">
                    Notificar cliente por email
                  </span>
                  <p className="text-[12px] text-[var(--color-text-tertiary)]">
                    Envia um email automático para o cliente quando um novo material com visibilidade &quot;cliente&quot; é adicionado ao projeto.
                  </p>
                </div>
              </label>
            </div>

            {/* Logo */}
            <div className="flex flex-col gap-2">
              <Label>Logo</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleLogoUpload(f);
                  e.target.value = '';
                }}
                disabled={!isOwner}
              />
              {logoUrl ? (
                <div className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="Logo" className="h-16 w-16 rounded-[var(--radius-md)] object-contain bg-[var(--color-bg-surface-subtle)]" />
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!isOwner || uploadingLogo}
                      className="text-[13px] font-medium text-[var(--color-brand-accent)] hover:underline disabled:opacity-50"
                    >
                      {uploadingLogo ? 'Enviando…' : 'Trocar logo'}
                    </button>
                    <button
                      type="button"
                      onClick={handleLogoRemove}
                      disabled={!isOwner}
                      className="text-[12px] font-medium text-[var(--color-error-600)] hover:underline disabled:opacity-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!isOwner || uploadingLogo}
                  className="flex h-[88px] flex-col items-center justify-center gap-1 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-surface)] disabled:opacity-50"
                >
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">
                    {uploadingLogo ? 'Enviando…' : 'Clique para enviar logo'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-tertiary)]">PNG, JPG ou SVG, até 5MB</p>
                </button>
              )}
            </div>

            {dadosError && <ErrorCard message={dadosError} />}

            {isOwner && <SaveBar saving={savingDados} saved={dadosSaved} />}
          </form>
        </Reveal>
      )}

      {/* ── TAB: ENDEREÇO ──────────────────────────────────── */}
      {activeTab === 'endereco' && (
        <Reveal delay={isOwner ? 80 : 120}>
          <form onSubmit={onSubmitEndereco} className="flex flex-col gap-6" noValidate>
            <AddressFields
              value={address}
              onChange={setAddress}
              prefix="company"
              label="Endereço da empresa"
              disabled={!isOwner}
            />

            {enderecoError && <ErrorCard message={enderecoError} />}

            {isOwner && <SaveBar saving={savingEndereco} saved={enderecoSaved} />}
          </form>
        </Reveal>
      )}

      {/* ── TAB: FINANCEIRO ────────────────────────────────── */}
      {activeTab === 'financeiro' && (
        <Reveal delay={isOwner ? 80 : 120}>
          <div className="flex flex-col gap-8">
            {/* Banner plano gratuito */}
            {planInfo && (planInfo.plan === 'free' || planInfo.plan === 'trial') && !company?.is_ambassador && (
              <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-info-200)] bg-[var(--color-info-50)] p-5">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-info-600)]" fill="none">
                    <path d="M4 11l2-6h4l2 6M5 8h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="8" cy="14" r="1" fill="currentColor" />
                  </svg>
                  <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    Você está no plano gratuito
                  </span>
                </div>
                <p className="text-[13px] text-[var(--color-text-secondary)]">
                  Clientes: {planInfo.usage.clients}/{planInfo.limits.maxClients ?? '∞'} ativos
                  {' · '}
                  Projetos: {planInfo.usage.projects}/{planInfo.limits.maxProjects ?? '∞'}
                </p>
                <p className="text-[13px] text-[var(--color-text-secondary)]">
                  Faça upgrade para desbloquear mais projetos e clientes ilimitados.
                </p>
                <button
                  type="button"
                  onClick={() => document.getElementById('plan-cards')?.scrollIntoView({ behavior: 'smooth' })}
                  className="self-start text-[13px] font-medium text-[var(--color-brand-accent)] hover:underline"
                >
                  Ver planos
                </button>
              </div>
            )}

            {/* Banner de Embaixador */}
            {ambassadorInfo && (
              <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border-2 border-[var(--color-warning-300)] bg-gradient-to-br from-[var(--color-warning-50)] to-[var(--color-bg-surface)] p-5">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-5 w-5 text-[var(--color-warning-500)]" fill="none">
                    <path d="M8 1l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 11.8 3.8 14l.8-4.7L1.2 6l4.7-.7L8 1z" fill="currentColor" stroke="currentColor" strokeWidth="0.5" />
                  </svg>
                  <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                    Você é um Embaixador Prumum
                  </span>
                </div>

                <div className="flex flex-col gap-2 text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--color-text-tertiary)]">Seu cupom:</span>
                    <span className="rounded-[var(--radius-sm)] bg-[var(--color-warning-100)] px-2 py-0.5 font-mono text-[13px] font-semibold text-[var(--color-warning-700)]">
                      {ambassadorInfo.couponCode}
                    </span>
                  </div>
                  <p className="text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-text-tertiary)]">Desconto para indicados:</span>{' '}
                    <span className="font-medium text-[var(--color-text-primary)]">{ambassadorInfo.discountPercent}%</span>
                  </p>
                  <p className="text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-text-tertiary)]">Sua comissão:</span>{' '}
                    <span className="font-medium text-[var(--color-text-primary)]">
                      {ambassadorInfo.commissionPercent}% ({formatCurrency(ambassadorInfo.commissionPerReferral)} por indicado/mês)
                    </span>
                  </p>
                  <p className="text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-text-tertiary)]">Indicados ativos:</span>{' '}
                    <span className="font-medium text-[var(--color-text-primary)]">{ambassadorInfo.activeReferrals}</span>
                  </p>
                  <p className="text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-text-tertiary)]">Ganho mensal estimado:</span>{' '}
                    <span className="font-semibold text-[var(--color-success-600)]">
                      {formatCurrency(ambassadorInfo.totalMonthlyCommission)}
                    </span>
                  </p>
                </div>

                <p className="mt-1 text-[13px] font-medium text-[var(--color-warning-700)]">
                  Como embaixador, sua mensalidade é gratuita.
                </p>
              </div>
            )}

            {/* Assinatura */}
            {loadingSub ? (
              <div className="flex flex-col gap-3">
                <div className="h-5 w-40 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-24 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            ) : company?.is_ambassador ? (
              /* embaixador — sem assinatura necessária */
              null
            ) : subscription && subscription.status === 'ACTIVE' ? (
              /* ── assinatura ativa ─────────────────────────── */
              <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-success-500)]" fill="none">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    Assinatura ativa
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
                  <p>
                    <span className="text-[var(--color-text-tertiary)]">Plano:</span>{' '}
                    {planInfo ? ({ free: 'Gratuito', trial: 'Gratuito', starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' }[planInfo.plan] ?? planInfo.plan) : 'Gratuito'}
                    {' · '}
                    {subscription.value != null ? formatCurrency(subscription.value) : '—'}/mês
                  </p>
                  <p>
                    <span className="text-[var(--color-text-tertiary)]">Pagamento:</span>{' '}
                    {billingTypeLabels[subscription.billing_type ?? ''] ?? subscription.billing_type ?? '—'}
                  </p>
                  {subscription.next_due_date && (
                    <p>
                      <span className="text-[var(--color-text-tertiary)]">Próximo vencimento:</span>{' '}
                      {formatDate(subscription.next_due_date)}
                    </p>
                  )}
                </div>

                {/* Cards dos outros planos (desabilitados por enquanto) */}
                <div id="plan-cards" className="mt-2 grid gap-3 sm:grid-cols-3">
                  {PLAN_CARDS.map((pc) => {
                    const isCurrent = planInfo?.plan === pc.key;
                    const discountPercent = couponUsage?.coupon?.discount_percent ?? 0;
                    const discounted = discountPercent > 0 ? pc.price * (1 - discountPercent / 100) : null;
                    return (
                      <div
                        key={pc.key}
                        className={`flex flex-col gap-3 rounded-[var(--radius-lg)] border p-4 ${
                          isCurrent
                            ? 'border-[var(--color-brand-primary)] bg-[var(--color-bg-surface)]'
                            : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)] opacity-60'
                        }`}
                      >
                        <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">{pc.label}</span>
                        <div className="text-[13px] text-[var(--color-text-secondary)]">
                          {discounted != null ? (
                            <>
                              <span className="line-through text-[var(--color-text-tertiary)]">{formatCurrency(pc.price)}</span>{' '}
                              <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(discounted)}/mês</span>
                            </>
                          ) : (
                            <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(pc.price)}/mês</span>
                          )}
                        </div>
                        <ul className="flex flex-col gap-1 text-[12px] text-[var(--color-text-secondary)]">
                          <li>{pc.projectsLabel}</li>
                          <li>{pc.clientsLabel}</li>
                        </ul>
                        {isCurrent ? (
                          <Badge tone="success">Plano atual</Badge>
                        ) : (
                          <Button disabled className="mt-auto text-[12px]">
                            Mudar plano
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ── sem assinatura — cards de planos ────────── */
              <div className="flex flex-col gap-5">
                {/* Cupom aplicado */}
                {couponUsage?.coupon && (
                  <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-success-200)] bg-[var(--color-success-50)] px-3 py-2">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-[var(--color-success-600)]" fill="none">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p className="text-[13px] text-[var(--color-success-700)]">
                      Cupom <span className="font-semibold">{couponUsage.coupon.code}</span> aplicado — {couponUsage.coupon.discount_percent}% de desconto por {couponUsage.coupon.duration_months} meses
                    </p>
                  </div>
                )}

                {/* Input de cupom (apenas quando não tem cupom aplicado e é owner) */}
                {isOwner && !couponUsage && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
                      Tem um cupom?
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Digite o código"
                        className="flex-1 font-mono uppercase"
                      />
                      <Button
                        type="button"
                        onClick={onApplyCoupon}
                        disabled={applyCoupon.isPending || !couponCode.trim()}
                      >
                        {applyCoupon.isPending ? 'Aplicando...' : 'Aplicar'}
                      </Button>
                    </div>
                    {couponError && (
                      <p className="text-[13px] text-[var(--color-error-600)]">{couponError}</p>
                    )}
                  </div>
                )}

                {/* Forma de pagamento */}
                {isOwner && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
                      Forma de pagamento:
                    </p>
                    <div className="flex gap-2">
                      {(['PIX', 'BOLETO', 'CREDIT_CARD'] as const).map((bt) => (
                        <button
                          key={bt}
                          type="button"
                          onClick={() => setBillingType(bt)}
                          className={`rounded-[var(--radius-md)] border px-4 py-2 text-[13px] font-medium transition-colors ${
                            billingType === bt
                              ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                              : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]'
                          }`}
                        >
                          {billingTypeLabels[bt]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cards de planos */}
                <div id="plan-cards" className="grid gap-3 sm:grid-cols-3">
                  {PLAN_CARDS.map((pc) => {
                    const discountPercent = couponUsage?.coupon?.discount_percent ?? 0;
                    const discounted = discountPercent > 0 ? pc.price * (1 - discountPercent / 100) : null;
                    return (
                      <div
                        key={pc.key}
                        className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 transition-all hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                      >
                        <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">{pc.label}</span>
                        <div className="text-[14px]">
                          {discounted != null ? (
                            <>
                              <span className="line-through text-[var(--color-text-tertiary)]">{formatCurrency(pc.price)}</span>{' '}
                              <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(discounted)}/mês</span>
                            </>
                          ) : (
                            <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(pc.price)}/mês</span>
                          )}
                        </div>
                        <ul className="flex flex-col gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
                          <li className="flex items-center gap-1.5">
                            <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-success-500)]" fill="none">
                              <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {pc.projectsLabel}
                          </li>
                          <li className="flex items-center gap-1.5">
                            <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-[var(--color-success-500)]" fill="none">
                              <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {pc.clientsLabel}
                          </li>
                        </ul>
                        {isOwner ? (
                          <Button
                            onClick={() => onSubscribe(pc.key)}
                            disabled={createSubscription.isPending && selectedPlan === pc.key}
                            className="mt-auto"
                          >
                            {createSubscription.isPending && selectedPlan === pc.key ? 'Processando...' : 'Assinar'}
                          </Button>
                        ) : (
                          <p className="mt-auto text-[12px] text-[var(--color-text-tertiary)]">
                            Apenas o owner pode assinar.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {subError && <ErrorCard message={subError} />}
              </div>
            )}

            {/* Histórico de pagamentos */}
            {!loadingPayments && payments && payments.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  Histórico de pagamentos
                </h2>

                <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)]">
                        <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Data</th>
                        <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Valor</th>
                        <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id} className="border-b border-[var(--color-border-default)] last:border-b-0">
                          <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                            {p.due_date ? formatDate(p.due_date) : '—'}
                          </td>
                          <td className="px-4 py-3 text-[var(--color-text-primary)]">
                            {formatCurrency(p.value)}
                          </td>
                          <td className="px-4 py-3">{paymentStatusBadge(p.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!loadingPayments && (!payments || payments.length === 0) && subscription && (
              <p className="text-[13px] text-[var(--color-text-tertiary)]">
                Nenhum pagamento registrado.
              </p>
            )}
          </div>
        </Reveal>
      )}

      {/* ── TAB: CONTRATOS (TEMPLATES) ────────────────────── */}
      {activeTab === 'contratos' && companyId && (
        <Reveal delay={isOwner ? 80 : 120}>
          <ContractTemplatesTab companyId={companyId} isOwner={isOwner} />
        </Reveal>
      )}

    </div>
  );
}

/* ── Services Tab — movido para /painel/servicos ───────── */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function _ServicesTabRemoved({ companyId, isOwner }: { companyId: string; isOwner: boolean }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: services, isLoading } = trpc.services.list.useQuery({ companyId });

  const createService = trpc.services.create.useMutation({
    onSuccess: () => {
      utils.services.list.invalidate();
      setCreating(false);
      setNewName('');
      setNewCategory('');
      setNewDescription('');
      setNewPrice('');
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const archiveService = trpc.services.archive.useMutation({
    onSuccess: () => utils.services.list.invalidate(),
  });

  const toggleServiceEnabled = trpc.services.toggleEnabled.useMutation({
    onSuccess: () => utils.services.list.invalidate(),
  });

  function handleCreate() {
    setError(null);
    if (!newName.trim()) {
      setError('O nome do serviço é obrigatório.');
      return;
    }
    const price = newPrice.trim()
      ? parseFloat(newPrice.replace(/[^\d.,]/g, '').replace(',', '.'))
      : undefined;
    createService.mutate({
      companyId,
      name: newName.trim(),
      category: newCategory.trim() || undefined,
      description: newDescription.trim() || undefined,
      defaultPrice: price && !isNaN(price) ? price : undefined,
    });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
        ))}
      </div>
    );
  }

  // Agrupar por categoria
  const grouped = new Map<string, typeof services>();
  for (const svc of services ?? []) {
    const cat = svc.category ?? 'Outros';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(svc);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            Serviços
          </h2>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            Catálogo de serviços oferecidos pelo escritório.
          </p>
        </div>
        {isOwner && !creating && (
          <Button onClick={() => setCreating(true)}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Novo serviço
          </Button>
        )}
      </div>

      {/* Formulário de criação */}
      {creating && (
        <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">Novo serviço</span>
            <button
              type="button"
              onClick={() => { setCreating(false); setError(null); setNewName(''); setNewCategory(''); setNewDescription(''); setNewPrice(''); }}
              className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Cancelar
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="svc-name">Nome *</Label>
            <Input
              id="svc-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex: Projeto de interiores"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="svc-category">Categoria</Label>
            <Input
              id="svc-category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Ex: PROJETOS"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="svc-description">Descrição</Label>
            <Input
              id="svc-description"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Descrição opcional"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="svc-price">Preço padrão</Label>
            <Input
              id="svc-price"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="R$ 0,00"
            />
          </div>

          {error && <ErrorCard message={error} />}

          <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-4">
            <Button onClick={handleCreate} disabled={createService.isPending}>
              {createService.isPending ? 'Salvando…' : 'Criar serviço'}
            </Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!creating && services && services.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum serviço cadastrado ainda.
          </p>
          {isOwner && (
            <Button onClick={() => setCreating(true)} variant="ghost">
              Criar primeiro serviço
            </Button>
          )}
        </div>
      )}

      {/* Lista agrupada por categoria */}
      {services && services.length > 0 && (
        <div className="flex flex-col gap-6">
          {Array.from(grouped.entries()).map(([category, items]) => (
            <div key={category} className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                {category}
              </span>
              <div className="flex flex-col gap-1.5">
                {items?.map((svc) => {
                  const enabled = !svc.disabled;
                  return (
                    <div
                      key={svc.id}
                      className={`flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all duration-150 hover:border-[var(--color-border-strong)] sm:flex-row sm:items-center sm:justify-between ${!enabled ? 'opacity-50' : ''}`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {isOwner && (
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(e) => toggleServiceEnabled.mutate({ serviceId: svc.id, companyId, enabled: e.target.checked })}
                            disabled={toggleServiceEnabled.isPending}
                            className="h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                            title={enabled ? 'Desabilitar serviço' : 'Habilitar serviço'}
                          />
                        )}
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{svc.name}</span>
                          {svc.description && (
                            <span className="text-[12.5px] text-[var(--color-text-tertiary)]">{svc.description}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {svc.default_price != null && (
                          <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                            {formatCurrency(svc.default_price)}
                          </span>
                        )}
                        {isOwner && !!svc.company_id && (
                          <button
                            type="button"
                            onClick={() => archiveService.mutate({ id: svc.id, companyId })}
                            disabled={archiveService.isPending}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                            title="Excluir"
                          >
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                              <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Variáveis disponíveis ──────────────────────────────── */

const TEMPLATE_VARIABLES = [
  { group: 'Empresa', vars: ['empresa_nome', 'empresa_cnpj', 'empresa_endereco', 'empresa_telefone', 'empresa_email'] },
  { group: 'Cliente', vars: ['cliente_nome', 'cliente_cpf', 'cliente_email', 'cliente_telefone', 'cliente_endereco'] },
  { group: 'Projeto', vars: ['projeto_nome', 'projeto_endereco', 'projeto_comodos'] },
  { group: 'Contrato', vars: ['contrato_valor', 'contrato_data', 'contrato_cidade'] },
  { group: 'Responsável', vars: ['responsavel_nome', 'responsavel_titulo'] },
];

/* ── Contract Templates Tab ─────────────────────────────── */

function ContractTemplatesTab({ companyId, isOwner }: { companyId: string; isOwner: boolean }) {
  const [editingTemplate, setEditingTemplate] = useState<{ id: string; name: string; content: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newContent, setNewContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: templates, isLoading } = trpc.contractTemplates.list.useQuery({ companyId });

  const createTemplate = trpc.contractTemplates.create.useMutation({
    onSuccess: () => {
      utils.contractTemplates.list.invalidate();
      setCreating(false);
      setNewName('');
      setNewContent('');
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const updateTemplate = trpc.contractTemplates.update.useMutation({
    onSuccess: () => {
      utils.contractTemplates.list.invalidate();
      setEditingTemplate(null);
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const archiveTemplate = trpc.contractTemplates.archive.useMutation({
    onSuccess: () => utils.contractTemplates.list.invalidate(),
  });

  const toggleDefault = trpc.contractTemplates.toggleDefault.useMutation({
    onSuccess: () => utils.contractTemplates.list.invalidate(),
  });

  const forkFromSystem = trpc.contractTemplates.forkFromSystem.useMutation({
    onSuccess: (data) => {
      utils.contractTemplates.list.invalidate();
      // Abre o fork recém-criado em modo edição
      setEditingTemplate({ id: data.id, name: data.name, content: data.content });
    },
    onError: (err) => setError(err.message),
  });

  const [viewingTemplate, setViewingTemplate] = useState<{ name: string; content: string } | null>(null);

  function handleCreate() {
    setError(null);
    if (!newName.trim() || !newContent.trim()) {
      setError('Nome e conteúdo são obrigatórios.');
      return;
    }
    createTemplate.mutate({ companyId, name: newName.trim(), content: newContent });
  }

  function handleSaveEdit() {
    if (!editingTemplate) return;
    setError(null);
    updateTemplate.mutate({ id: editingTemplate.id, companyId, name: editingTemplate.name, content: editingTemplate.content });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
        ))}
      </div>
    );
  }

  // Editor view (create or edit)
  if (creating || editingTemplate) {
    const isEdit = !!editingTemplate;
    const name = isEdit ? editingTemplate!.name : newName;
    const content = isEdit ? editingTemplate!.content : newContent;
    const setName = isEdit ? (v: string) => setEditingTemplate({ ...editingTemplate!, name: v }) : setNewName;
    const setContent = isEdit ? (v: string) => setEditingTemplate({ ...editingTemplate!, content: v }) : setNewContent;
    const saving = isEdit ? updateTemplate.isPending : createTemplate.isPending;

    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            {isEdit ? 'Editar template' : 'Novo template'}
          </h2>
          <button
            type="button"
            onClick={() => { setEditingTemplate(null); setCreating(false); setError(null); }}
            className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Cancelar
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="tpl-name">Nome do template *</Label>
          <Input
            id="tpl-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Contrato padrão de projeto"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="tpl-content">Conteúdo *</Label>
          <textarea
            id="tpl-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            placeholder="Digite o conteúdo do contrato usando as variáveis disponíveis…"
            className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14px] leading-[1.7] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
            style={{ fontFamily: 'var(--font-body)', resize: 'vertical' }}
          />
        </div>

        {/* Referência de variáveis */}
        <details className="group">
          <summary className="cursor-pointer text-[13px] font-medium text-[var(--color-brand-accent)] hover:underline">
            Ver variáveis disponíveis
          </summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {TEMPLATE_VARIABLES.map((group) => (
              <div key={group.group} className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                  {group.group}
                </span>
                {group.vars.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setContent(content + `[${v}]`)}
                    className="flex items-center gap-1.5 text-left text-[12px] font-mono text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)]"
                  >
                    <span className="rounded bg-[var(--color-bg-surface-subtle)] px-1.5 py-0.5">[{v}]</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </details>

        {error && <ErrorCard message={error} />}

        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button
            onClick={isEdit ? handleSaveEdit : handleCreate}
            disabled={saving}
          >
            {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Criar template'}
          </Button>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            Templates de contrato
          </h2>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            Modelos reutilizáveis com variáveis automáticas.
          </p>
        </div>
        {isOwner && (
          <Button onClick={() => setCreating(true)}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Novo template
          </Button>
        )}
      </div>

      {templates && templates.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum template criado ainda.
          </p>
          {isOwner && (
            <Button onClick={() => setCreating(true)} variant="ghost">
              Criar primeiro template
            </Button>
          )}
        </div>
      )}

      {templates && templates.length > 0 && (
        <div className="flex flex-col gap-2">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 transition-all duration-150 hover:border-[var(--color-border-strong)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-[var(--color-text-tertiary)]" fill="none">
                    <path d="M10 1H4a1.5 1.5 0 0 0-1.5 1.5v11A1.5 1.5 0 0 0 4 15h8a1.5 1.5 0 0 0 1.5-1.5V4.5L10 1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M10 1v4h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                    {tpl.name}
                  </span>
                  {tpl.is_default && <Badge tone="brand">Padrão</Badge>}
                </div>
                <span className="text-[12.5px] text-[var(--color-text-tertiary)]">
                  {tpl.content.length > 80 ? tpl.content.slice(0, 80) + '…' : tpl.content}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {/* Favorito — toggle (apenas templates da empresa) */}
                {!!tpl.company_id && isOwner && (
                  <button
                    type="button"
                    onClick={() => toggleDefault.mutate({ id: tpl.id, companyId })}
                    disabled={toggleDefault.isPending}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] transition-colors ${
                      tpl.is_default
                        ? 'text-[var(--color-warning-500)] hover:bg-[var(--color-warning-100)]'
                        : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-warning-100)] hover:text-[var(--color-warning-500)]'
                    }`}
                    title={tpl.is_default ? 'Remover dos favoritos' : 'Definir como padrão'}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill={tpl.is_default ? 'currentColor' : 'none'}>
                      <path d="M8 1.5l1.9 3.8 4.2.6-3 3 .7 4.1L8 11l-3.8 2 .7-4.1-3-3 4.2-.6L8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
                {/* Ver — sempre disponível */}
                <button
                  type="button"
                  onClick={() => setViewingTemplate({ name: tpl.name, content: tpl.content })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                  title="Visualizar"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                    <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </button>
                {/* Editar — sistema faz fork, empresa edita direto */}
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!tpl.company_id) {
                        // Template do sistema → cria fork e abre em edição
                        forkFromSystem.mutate({ systemTemplateId: tpl.id, companyId });
                      } else {
                        setEditingTemplate({ id: tpl.id, name: tpl.name, content: tpl.content });
                      }
                    }}
                    disabled={forkFromSystem.isPending}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                    title={tpl.company_id ? 'Editar' : 'Personalizar (cria cópia editável)'}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
                {/* Duplicar — apenas empresa */}
                {!!tpl.company_id && isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      const existingNames = new Set((templates ?? []).map((t) => t.name.toLowerCase()));
                      let copyName = `${tpl.name} (cópia)`;
                      let n = 2;
                      while (existingNames.has(copyName.toLowerCase())) {
                        copyName = `${tpl.name} (cópia ${n})`;
                        n++;
                      }
                      createTemplate.mutate({ companyId, name: copyName, content: tpl.content });
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                    title="Duplicar"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M3 11V3a1.5 1.5 0 0 1 1.5-1.5H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </button>
                )}
                {/* Arquivar — apenas empresa, sistema não pode */}
                {!!tpl.company_id && isOwner && (
                  <button
                    type="button"
                    onClick={() => archiveTemplate.mutate({ id: tpl.id, companyId })}
                    disabled={archiveTemplate.isPending}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                    title="Arquivar"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de visualização formatada do template */}
      {viewingTemplate && (
        <TemplatePreviewModal
          name={viewingTemplate.name}
          content={viewingTemplate.content}
          onClose={() => setViewingTemplate(null)}
        />
      )}
    </div>
  );
}

/* ── Modal de preview do template (mesmo visual do contrato) ────────── */

function TemplatePreviewModal({ name, content, onClose }: { name: string; content: string; onClose: () => void }) {
  const lines = content.split('\n');
  const firstLine = lines[0]?.trim() ?? '';
  const isFirstLineTitle = firstLine === firstLine.toUpperCase() && firstLine.length > 10;
  const body = isFirstLineTitle ? lines.slice(1).join('\n').trim() : content;
  const displayTitle = isFirstLineTitle ? firstLine : name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm p-4">
      <div
        className="flex max-h-[90vh] w-full max-w-[800px] flex-col rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-xl)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        {/* Barra superior fora do contrato (fecha modal) */}
        <div className="flex items-center justify-between border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-5 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
            Pré-visualização do template
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Conteúdo formatado */}
        <div className="flex-1 overflow-auto">
          {/* Header branded */}
          <div className="relative overflow-hidden bg-[var(--color-brand-primary)] px-6 py-8 sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />
            <div className="pointer-events-none absolute -left-8 bottom-0 h-24 w-24 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />
            <div className="relative">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/60">[empresa_nome]</p>
              <h2 className="mt-2 font-[var(--font-display)] text-[22px] font-bold leading-tight text-white sm:text-[26px]">
                {displayTitle}
              </h2>
              {isFirstLineTitle && (
                <p className="mt-1.5 text-[13px] font-medium" style={{ color: 'var(--color-brand-accent)' }}>
                  {name}
                </p>
              )}
            </div>
          </div>

          {/* Partes */}
          <div className="grid grid-cols-1 gap-px border-b border-[var(--color-border-default)] bg-[var(--color-border-default)] sm:grid-cols-2">
            <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand-primary)]">
                  <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                    <path d="M2 12h10M4 12V6l3-2.5L10 6v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M6 12V9h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">Contratada</span>
              </div>
              <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">[empresa_nome]</p>
              <p className="text-[12px] text-[var(--color-text-secondary)]">CNPJ: [empresa_cnpj]</p>
              <p className="text-[12px] text-[var(--color-text-tertiary)]">[empresa_endereco]</p>
              <p className="text-[12px] text-[var(--color-text-tertiary)]">[empresa_telefone] · [empresa_email]</p>
            </div>
            <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }}>
                  <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                    <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M2.5 13c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">Contratante</span>
              </div>
              <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">[cliente_nome]</p>
              <p className="text-[12px] text-[var(--color-text-secondary)]">CPF: [cliente_cpf]</p>
              <p className="text-[12px] text-[var(--color-text-tertiary)]">[cliente_endereco]</p>
              <p className="text-[12px] text-[var(--color-text-tertiary)]">[cliente_telefone] · [cliente_email]</p>
            </div>
          </div>

          {/* Resumo */}
          <div className="border-b border-[var(--color-border-default)] px-6 py-6 sm:px-10">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
              Resumo do contrato
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <PreviewCard label="Projeto" color="var(--color-chip-info-bg)" iconColor="var(--color-chip-info-fg)" value="[projeto_nome]" sub="[projeto_endereco]" />
              <PreviewCard label="Valor" color="var(--color-chip-success-bg)" iconColor="var(--color-chip-success-fg)" value="[contrato_valor]" />
              <PreviewCard label="Data" color="var(--color-chip-warning-bg)" iconColor="var(--color-chip-warning-fg)" value="[contrato_data]" />
              <PreviewCard label="Ambientes" color="var(--color-chip-neutral-bg)" iconColor="#5b6b7f" value="[projeto_comodos]" />
            </div>
          </div>

          {/* Corpo */}
          <div className="px-6 py-8 sm:px-10">
            <div className="text-[13.5px] leading-[1.85] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-body)' }}>
              {(() => {
                const bodyLines = body.split('\n');
                const elements: React.ReactNode[] = [];
                let clauseIdx = 0;
                for (let i = 0; i < bodyLines.length; i++) {
                  const trimmed = bodyLines[i]!.trim();
                  if (!trimmed) { elements.push(<div key={i} className="h-3" />); continue; }

                  const isClauseHeader = /^CL[ÁA]USULA/i.test(trimmed) ||
                    (trimmed === trimmed.toUpperCase() && trimmed.length > 15 && /[A-ZÀ-Ú]/.test(trimmed));

                  if (isClauseHeader) {
                    clauseIdx++;
                    const numMatch = trimmed.match(/^CL[ÁA]USULA\s+([\w]+)/i);
                    const num = numMatch?.[1] ?? String(clauseIdx);
                    elements.push(
                      <div key={i} className="mt-6 mb-3 flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[12px] font-bold text-white" style={{ backgroundColor: 'var(--color-brand-primary)' }}>
                          {num.length <= 3 ? num : clauseIdx}
                        </div>
                        <div className="flex-1 border-b-2 border-[var(--color-brand-primary)] pb-1">
                          <p className="text-[13px] font-bold uppercase tracking-[0.04em] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>{trimmed}</p>
                        </div>
                      </div>
                    );
                    continue;
                  }

                  const subMatch = trimmed.match(/^(\d+\.\d+\.?\d*\.?\s*)/);
                  if (subMatch) {
                    elements.push(
                      <div key={i} className="mt-2 mb-1 flex gap-2">
                        <span className="mt-0.5 shrink-0 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-primary) 10%, var(--color-bg-surface))', color: 'var(--color-brand-primary)' }}>
                          {subMatch[1]!.trim()}
                        </span>
                        <p className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">{trimmed.replace(subMatch[1]!, '')}</p>
                      </div>
                    );
                    continue;
                  }

                  if (/^[•●\-\*]\s/.test(trimmed)) {
                    elements.push(
                      <div key={i} className="ml-6 flex items-start gap-2.5 py-0.5">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }} />
                        <p className="text-[13px] leading-[1.75] text-[var(--color-text-secondary)]">{trimmed.replace(/^[•●\-\*]\s*/, '')}</p>
                      </div>
                    );
                    continue;
                  }

                  elements.push(<p key={i} className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">{trimmed}</p>);
                }
                return elements;
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewCard({ label, color, iconColor, value, sub }: { label: string; color: string; iconColor: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: color, color: iconColor }}>
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
          <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>{label}</p>
        <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{value}</p>
        {sub && <p className="mt-0.5 text-[11.5px] text-[var(--color-text-tertiary)]">{sub}</p>}
      </div>
    </div>
  );
}
