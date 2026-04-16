import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { PageIntro } from '@/components/site/page-intro';
import { Reveal } from '@/components/site/reveal';
import { ContactForm } from './contact-form';

export const metadata: Metadata = {
  title: 'Contato',
  description:
    'Fale com o time do Prumum e conheça a plataforma de gestão para escritórios de arquitetura.',
};

export default function ContatoPage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <PageIntro
          eyebrow="Contato"
          title={
            <>
              Vamos conversar sobre a{' '}
              <span className="italic font-medium text-[var(--color-text-secondary)]">
                gestão do seu escritório
              </span>
              .
            </>
          }
          lead="Nos conte brevemente sobre o seu escritório e vamos te mostrar como o Prumum pode ajudar a organizar a operação."
        />

        <section className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 pb-32 pt-16 md:pt-20">
            <div className="grid gap-12 md:grid-cols-[360px_1fr] md:gap-20">
              <Reveal>
                <aside className="md:sticky md:top-[88px] md:self-start">
                  <p className="technical-label">Canais diretos</p>
                  <dl className="mt-4 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                    <div className="group flex flex-col gap-1 py-4 transition-all hover:pl-1">
                      <dt className="technical-label">E-mail</dt>
                      <dd>
                        <a
                          href="mailto:contato@prumum.com"
                          className="relative inline-block text-[15.5px] font-medium text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-brand-accent)]"
                        >
                          contato@prumum.com
                          <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 py-4">
                      <dt className="technical-label">Retorno</dt>
                      <dd className="flex items-center gap-2 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inset-0 animate-ping rounded-full bg-[var(--color-success-500)] opacity-60" />
                          <span className="relative h-1.5 w-1.5 rounded-full bg-[var(--color-success-500)]" />
                        </span>
                        Em até 1 dia útil com os próximos passos.
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 py-4">
                      <dt className="technical-label">Localização</dt>
                      <dd className="text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                        Recife, Pernambuco · atuamos remoto em todo o Brasil
                      </dd>
                    </div>
                  </dl>

                  <p className="technical-label mt-10">Por que preencher</p>
                  <p className="mt-3 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
                    Antes da demonstração, ajuda entender o tamanho e o contexto do
                    seu escritório — assim conseguimos mostrar exatamente o que importa
                    pra sua rotina.
                  </p>
                </aside>
              </Reveal>

              <Reveal delay={120}>
                <div>
                  <div className="flex items-center gap-3">
                    <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                    <p
                      className="technical-label"
                      style={{ color: 'var(--color-brand-accent)' }}
                    >
                      Formulário
                    </p>
                  </div>
                  <div className="mt-6">
                    <ContactForm />
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
