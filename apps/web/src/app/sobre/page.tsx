import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { FinalCta } from '@/components/site/final-cta';
import { Reveal } from '@/components/site/reveal';

export const metadata: Metadata = {
  title: 'Sobre · Gestão para Escritórios de Arquitetura',
  description:
    'Entenda a visão do Prumum e por que o produto foi criado para transformar a gestão de escritórios de arquitetura.',
};

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

const visionPoints = [
  { text: 'Construir a partir de operação real, não de hipótese', accent: 'brand' },
  { text: 'Crescer por aderência prática, não por excesso de escopo', accent: 'terracotta' },
  { text: 'Preservar a experiência elegante e especializada', accent: 'success' },
  { text: 'Ampliar o valor entregue sem ampliar o caos', accent: 'brand' },
] as const;

export default function SobrePage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        {/* Intro editorial */}
        <section className="relative overflow-hidden border-b border-[var(--color-border-default)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage:
                'linear-gradient(to bottom, black 10%, transparent 85%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, black 10%, transparent 85%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 60% 80% at 30% 20%, color-mix(in oklab, var(--color-brand-accent) 14%, transparent), transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative mx-auto w-full max-w-[1320px] px-8 pb-24 pt-20 md:pb-32 md:pt-28">
            <div
              className="fade-up flex items-center gap-3"
              style={{ '--delay': '0ms' } as React.CSSProperties}
            >
              <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
              <p
                className="technical-label"
                style={{ color: 'var(--color-brand-accent)' }}
              >
                Sobre o Prumum
              </p>
            </div>
            <p
              className="fade-up mt-10 max-w-[900px] font-[var(--font-display)] text-[36px] font-medium leading-[1.2] tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[52px]"
              style={{ '--delay': '120ms' } as React.CSSProperties}
            >
              A arquitetura vende organização todos os dias.{' '}
              <span className="text-[var(--color-text-secondary)]">
                Mas boa parte dos escritórios ainda opera no improviso.
              </span>
            </p>
            <p
              className="fade-up mt-8 max-w-[640px] text-[17px] leading-[1.7] text-[var(--color-text-secondary)]"
              style={{ '--delay': '240ms' } as React.CSSProperties}
            >
              O Prumum existe para corrigir essa contradição. Uma plataforma
              especializada, pensada para a rotina do escritório de arquitetura,
              que traduz ordem, método e clareza para dentro da operação.
            </p>
          </div>
        </section>

        {/* 01 — Quem é o Prumum */}
        <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <div className="grid gap-10 md:grid-cols-[140px_1fr_1fr] md:gap-16">
              <Reveal>
                <span className="technical-number text-[42px] font-medium leading-none text-[var(--color-text-tertiary)] md:text-[56px]">
                  01
                </span>
              </Reveal>
              <Reveal delay={100}>
                <p className="technical-label mb-3">Quem é o Prumum</p>
                <h2 className="font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[38px]">
                  Um software de gestão especializado para escritórios de arquitetura.
                </h2>
              </Reveal>
              <Reveal delay={200}>
                <div className="md:pt-2">
                  <p className="text-[16px] leading-[1.7] text-[var(--color-text-secondary)]">
                    O Prumum nasce do encontro de dois territórios: a precisão técnica
                    da arquitetura e a disciplina de um software B2B maduro.
                  </p>
                  <p className="mt-4 text-[16px] leading-[1.7] text-[var(--color-text-secondary)]">
                    O nome vem da ideia de{' '}
                    <span className="font-medium text-[var(--color-brand-accent)]">
                      prumo
                    </span>
                    : alinhamento, eixo, técnica e controle. Atributos que o produto
                    traduz em uma experiência de uso.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Pull quote — entrada dramática */}
        <section className="relative overflow-hidden border-b border-[var(--color-border-default)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.2]"
            style={{
              background:
                'radial-gradient(ellipse 50% 70% at 50% 50%, color-mix(in oklab, var(--color-brand-accent) 18%, transparent), transparent 75%)',
            }}
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <div className="grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
              <div className="hidden md:block" aria-hidden="true" />
              <Reveal>
                <blockquote className="relative max-w-[820px]">
                  <span
                    className="absolute -left-4 -top-10 font-[var(--font-display)] font-medium leading-none text-[var(--color-brand-accent)] opacity-70 md:-left-8 md:-top-14"
                    style={{ fontSize: 'clamp(120px, 16vw, 180px)' }}
                    aria-hidden="true"
                  >
                    “
                  </span>
                  <p className="relative font-[var(--font-display)] text-[28px] font-medium leading-[1.3] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[36px]">
                    Prumum coloca a operação do escritório no{' '}
                    <span className="italic text-[var(--color-brand-accent)]">
                      mesmo nível de excelência
                    </span>{' '}
                    dos projetos que ele entrega.
                  </p>
                  <footer className="mt-8 flex items-center gap-3">
                    <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                    <span className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
                      Frase-conceito
                    </span>
                  </footer>
                </blockquote>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 02 — Por que o produto existe */}
        <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <div className="grid gap-10 md:grid-cols-[140px_1fr_1fr] md:gap-16">
              <Reveal>
                <span className="technical-number text-[42px] font-medium leading-none text-[var(--color-text-tertiary)] md:text-[56px]">
                  02
                </span>
              </Reveal>
              <Reveal delay={100}>
                <p className="technical-label mb-3">Por que o produto existe</p>
                <h2 className="font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[38px]">
                  Para transformar uma rotina fragmentada em gestão profissional.
                </h2>
              </Reveal>
              <Reveal delay={200}>
                <div className="md:pt-2">
                  <p className="text-[16px] leading-[1.7] text-[var(--color-text-secondary)]">
                    Escritórios de arquitetura possuem alta capacidade técnica e
                    criativa, mas frequentemente enfrentam dificuldades de gestão:
                    perda de informações, controle financeiro descentralizado, baixa
                    previsibilidade operacional e excesso de ferramentas desconectadas.
                  </p>
                  <p className="mt-4 text-[16px] leading-[1.7] text-[var(--color-text-secondary)]">
                    O Prumum existe para ocupar esse espaço com uma solução especializada
                    que converse com a realidade do arquiteto e do escritório, sem
                    parecer um ERP genérico.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 03 — Visão de futuro */}
        <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-canvas)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <div className="grid gap-10 md:grid-cols-[140px_1fr_1fr] md:gap-16">
              <Reveal>
                <span className="technical-number text-[42px] font-medium leading-none text-[var(--color-text-tertiary)] md:text-[56px]">
                  03
                </span>
              </Reveal>
              <Reveal delay={100}>
                <p className="technical-label mb-3">Visão de futuro</p>
                <h2 className="font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[38px]">
                  Ser referência em gestão especializada para arquitetura no Brasil.
                </h2>
              </Reveal>
              <Reveal delay={200}>
                <div className="md:pt-2">
                  <p className="text-[16px] leading-[1.7] text-[var(--color-text-secondary)]">
                    O produto evolui a partir do uso real em escritório piloto e cresce
                    com base em feedback contínuo. A ambição é construir uma plataforma
                    que una organização, produtividade, controle financeiro e visão
                    estratégica do negócio para o setor.
                  </p>
                  <ul className="mt-8 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                    {visionPoints.map((v, i) => (
                      <li
                        key={v.text}
                        className="group flex items-start gap-4 py-4 transition-all hover:pl-1"
                      >
                        <span
                          className="technical-number mt-1 text-[11px] font-medium transition-transform duration-300 group-hover:scale-110"
                          style={{ color: accentColor[v.accent] }}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <p className="text-[15px] leading-[1.55] text-[var(--color-text-primary)] transition-transform duration-300 group-hover:translate-x-0.5">
                          {v.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <FinalCta
          eyebrow="Conhecer o time"
          title="Quer conversar sobre o Prumum?"
          lead="Adoramos conhecer escritórios e entender o dia a dia da operação. Se preferir testar primeiro, é só criar uma conta gratuita."
          primaryHref="/contato"
          primaryLabel="Falar com o time"
          secondaryHref="/cadastro"
          secondaryLabel="Criar conta grátis"
        />
      </main>
      <SiteFooter />
    </>
  );
}
