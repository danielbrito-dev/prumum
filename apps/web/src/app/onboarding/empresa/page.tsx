import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PrumumMark } from '@/components/site/prumum-mark';
import { Reveal } from '@/components/site/reveal';
import { createServerSupabase } from '@/lib/supabase/server';
import { CompanyForm } from './company-form';

export const metadata: Metadata = {
  title: 'Configurar empresa',
  description: 'Configure a primeira empresa do seu escritório no Prumum.',
  robots: { index: false, follow: false },
};

const principles = [
  {
    title: 'É um workspace isolado',
    body: 'Cada empresa tem seus dados, equipe e clientes — totalmente separados.',
    accent: 'brand',
  },
  {
    title: 'Você é owner',
    body: 'A pessoa que cria a empresa entra como responsável principal.',
    accent: 'terracotta',
  },
  {
    title: 'Convide depois',
    body: 'Adicione equipe e gere acesso pra clientes quando quiser.',
    accent: 'success',
  },
] as const;

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

export default async function OnboardingEmpresaPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/entrar?next=/onboarding/empresa');
  }

  // Se já tem membership ativo, manda direto pro painel.
  // Tolerante a erro de tabela inexistente (migrations ainda não aplicadas).
  try {
    const { data: existing } = await supabase
      .from('memberships')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1);

    if (existing && existing.length > 0) {
      redirect('/painel');
    }
  } catch {
    // Ignora — provavelmente tabela não existe ainda
  }

  return (
    <main className="min-h-dvh bg-[var(--color-bg-canvas)]">
      <div className="grid min-h-dvh md:grid-cols-[1.05fr_1fr]">
        {/* ─── Editorial ─────────────────────────────────────────────── */}
        <aside className="relative overflow-hidden border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:border-b-0 md:border-r">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(ellipse at 30% 30%, black 25%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 30% 30%, black 25%, transparent 80%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 60% 70% at 25% 30%, color-mix(in oklab, var(--color-success-500) 12%, transparent), transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex h-full flex-col justify-between p-8 md:p-14">
            <Link
              href="/"
              aria-label="Voltar para a home"
              className="group inline-flex items-center gap-2.5 self-start"
            >
              <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
              <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                Prumum
              </span>
            </Link>

            <div className="my-12 max-w-[480px] md:my-0">
              <Reveal>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[var(--color-success-500)]" />
                  <p className="technical-label" style={{ color: 'var(--color-success-500)' }}>
                    Onboarding · Empresa
                  </p>
                </div>
                <h1 className="mt-6 font-[var(--font-display)] text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--color-text-primary)] md:text-[44px]">
                  Vamos configurar a{' '}
                  <span className="italic font-medium text-[var(--color-text-secondary)]">
                    primeira empresa.
                  </span>
                </h1>
                <p className="mt-5 max-w-[420px] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
                  No Prumum, cada escritório é uma <strong className="font-medium text-[var(--color-text-primary)]">empresa</strong> — um
                  workspace que reúne sua equipe, clientes, projetos e financeiro
                  em um só lugar.
                </p>
              </Reveal>

              <Reveal delay={120}>
                <p className="technical-label mt-10">Como funciona</p>
                <ul className="mt-3 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                  {principles.map((p, i) => (
                    <li
                      key={p.title}
                      className="group flex items-start gap-4 py-4 transition-all hover:pl-1"
                    >
                      <span
                        className="technical-number mt-1 text-[11px] font-medium transition-transform duration-300 group-hover:scale-110"
                        style={{ color: accentColor[p.accent] }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-[14.5px] font-medium leading-[1.4] text-[var(--color-text-primary)]">
                          {p.title}
                        </p>
                        <p className="mt-0.5 text-[13.5px] leading-[1.5] text-[var(--color-text-secondary)]">
                          {p.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <Reveal delay={240}>
              <div className="border-t border-[var(--color-border-default)] pt-6">
                <p className="text-[13px] leading-[1.55] text-[var(--color-text-tertiary)]">
                  Precisa entrar em uma empresa que já existe?{' '}
                  <span className="text-[var(--color-text-secondary)]">
                    Peça pra um membro te enviar um convite por e-mail — você cai
                    direto na empresa correta ao aceitar.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </aside>

        {/* ─── Form ───────────────────────────────────────────────────── */}
        <section className="flex items-center justify-center px-6 py-16 md:px-10 md:py-12">
          <Reveal delay={80}>
            <div className="w-full max-w-[420px]">
              <p className="technical-label">Nova empresa</p>
              <h2 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[32px]">
                Dados do seu escritório
              </h2>
              <p className="mt-2 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                Só o nome é obrigatório. O resto você pode preencher depois nas
                configurações.
              </p>

              <div className="mt-8">
                <CompanyForm />
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </main>
  );
}
