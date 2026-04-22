'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, DateInput, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { AddressFields, EMPTY_ADDRESS, type AddressData } from '@/components/forms/address-fields';

/* ── helpers ─────────────────────────────────────────────── */

const avatarColors = ['#2F3A4A', 'var(--color-chip-info-fg)', 'var(--color-chip-success-fg)', 'var(--color-chip-warning-fg)', 'var(--color-chip-accent-fg)'];

function getAvatarColor(name: string) {
  const code = name.charCodeAt(0) || 0;
  return avatarColors[code % avatarColors.length]!;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

/* ── page ────────────────────────────────────────────────── */

export default function PerfilPage() {
  const { data: profile, isLoading } = trpc.profile.get.useQuery();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [passwordSent, setPasswordSent] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (profile && !initialized) {
      setName(profile.name ?? '');
      setTitle(profile.title ?? '');
      setBio(profile.bio ?? '');
      setPhone(profile.phone ?? '');
      setBirthday(profile.birthday ?? '');
      setAddress({
        zip: profile.address_zip ?? '',
        street: profile.address_street ?? '',
        number: profile.address_number ?? '',
        neighborhood: profile.address_neighborhood ?? '',
        city: profile.address_city ?? '',
        state: profile.address_state ?? '',
      });
      setInitialized(true);
    }
  }, [profile, initialized]);

  const updateProfile = trpc.profile.update.useMutation({
    onSuccess: () => {
      utils.profile.get.invalidate();
      utils.auth.me.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (name.trim().length < 2) { setError('Informe seu nome.'); return; }
    updateProfile.mutate({
      name: name.trim(), title: title.trim() || null, bio: bio.trim() || null,
      phone: phone.trim() || null, birthday: birthday || null,
      addressZip: address.zip || null, addressStreet: address.street || null,
      addressNumber: address.number || null, addressNeighborhood: address.neighborhood || null,
      addressCity: address.city || null, addressState: address.state || null,
    });
  }

  async function handleResetPassword() {
    if (!profile?.email) return;
    setPasswordLoading(true);
    try {
      const supabase = createBrowserSupabase();
      await supabase.auth.resetPasswordForEmail(profile.email, { redirectTo: `${window.location.origin}/redefinir-senha` });
      setPasswordSent(true);
    } finally { setPasswordLoading(false); }
  }

  async function handleAvatarUpload(file: File) {
    if (!profile) return;
    if (file.size > 5 * 1024 * 1024) { setError('A imagem deve ter no máximo 5MB.'); return; }
    if (!file.type.startsWith('image/')) { setError('Selecione um arquivo de imagem.'); return; }
    setUploadingAvatar(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `avatars/${profile.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('project-files').upload(path, file, { cacheControl: '3600', upsert: true });
      if (uploadErr) { setError('Falha ao enviar imagem.'); return; }
      const { data: signedData } = await supabase.storage.from('project-files').createSignedUrl(path, 60 * 60 * 24 * 365);
      if (signedData?.signedUrl) await updateProfile.mutateAsync({ avatarUrl: signedData.signedUrl });
    } catch { setError('Erro ao atualizar avatar.'); }
    finally { setUploadingAvatar(false); }
  }

  /* ── loading ───────────────────────────────────────────── */

  if (isLoading || !profile) {
    return (
      <div className="mx-auto max-w-[640px]">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
            <div className="flex flex-col gap-2">
              <div className="h-5 w-40 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-3 w-52 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            <div className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          </div>
          <div className="h-20 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
      </div>
    );
  }

  const avatarUrl = profile.avatar_url;
  const displayName = profile.name ?? '';

  return (
    <div className="mx-auto max-w-[640px]">
      {/* header */}
      <Reveal>
        <div className="flex items-center gap-3 mb-1">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-accent)]">
            Meu perfil
          </span>
        </div>
        <h1 className="font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Meu perfil
        </h1>
      </Reveal>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-6" noValidate>
        {/* avatar card */}
        <Reveal delay={40}>
          <div className="flex items-center gap-5 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
            <div className="relative">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[20px] font-semibold text-white"
                  style={{ backgroundColor: getAvatarColor(displayName) }}
                >
                  {getInitials(displayName)}
                </div>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAvatarUpload(f); e.target.value = ''; }}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--color-bg-surface)] bg-[var(--color-brand-accent)] text-white shadow-[var(--shadow-sm)] transition-transform hover:scale-110 disabled:opacity-50"
                title="Alterar foto"
              >
                {uploadingAvatar ? (
                  <svg viewBox="0 0 16 16" className="h-3 w-3 animate-spin" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.6" /><path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                ) : (
                  <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none"><path d="M1 8.5V11h2.5M9.5 1.5l1 1M1.5 9l6.5-6.5 1 1L2.5 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
              </button>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[16px] font-semibold text-[var(--color-text-primary)]">{displayName}</span>
              {profile.title && (
                <span className="text-[13px] text-[var(--color-brand-accent)]">{profile.title}</span>
              )}
              <span className="text-[12px] text-[var(--color-text-tertiary)]">{profile.email}</span>
            </div>
          </div>
        </Reveal>

        {/* nome + título (grid 2 cols) */}
        <Reveal delay={60}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Nome *</Label>
              <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome completo" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Título profissional</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Arquiteto Responsável…" />
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--color-text-tertiary)]">
            O título será usado como assinatura nos registros do projeto.
          </p>
        </Reveal>

        {/* bio */}
        <Reveal delay={80}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bio">Bio <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span></Label>
            <textarea
              id="bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Uma breve descrição sobre você…"
              className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-[14px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
            />
          </div>
        </Reveal>

        {/* telefone + nascimento (grid 2 cols) */}
        <Reveal delay={100}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone">Telefone</Label>
              <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(00) 00000-0000" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="birthday">Data de nascimento</Label>
              <DateInput id="birthday" value={birthday} onChange={setBirthday} />
            </div>
          </div>
        </Reveal>

        {/* endereço */}
        <Reveal delay={120}>
          <div className="border-t border-[var(--color-border-default)] pt-5">
            <AddressFields value={address} onChange={setAddress} prefix="profile" label="Endereço" />
          </div>
        </Reveal>

        {/* erro */}
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" /><path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            <span>{error}</span>
          </div>
        )}

        {/* salvar */}
        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          {saved && (
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-success-700)]">
              <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none"><path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Salvo!
            </span>
          )}
        </div>
      </form>

      {/* segurança */}
      <Reveal delay={140}>
        <div className="mt-8 border-t border-[var(--color-border-default)] pt-6">
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: 'var(--color-chip-error-bg)', color: 'var(--color-chip-error-fg)' }}>
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                  <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  <circle cx="8" cy="10.5" r="1" fill="currentColor" />
                </svg>
              </div>
              <div className="flex flex-1 flex-col">
                <span className="text-[14px] font-medium text-[var(--color-text-primary)]">Segurança</span>
                <span className="text-[12px] text-[var(--color-text-tertiary)]">Alterar a senha de acesso à sua conta</span>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={handleResetPassword} disabled={passwordLoading || passwordSent}>
                {passwordLoading ? 'Enviando…' : passwordSent ? 'Link enviado!' : 'Alterar senha'}
              </Button>
            </div>
            {passwordSent && (
              <p className="mt-3 text-[12px] text-[var(--color-success-700)]">Link enviado para {profile.email}</p>
            )}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
