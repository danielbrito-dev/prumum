import Link from 'next/link';
import { PrumumMark } from './prumum-mark';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-canvas)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
              <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                Prumum
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
              Gestão para escritórios de arquitetura. Seu escritório em prumo — do
              comercial ao financeiro.
            </p>
          </div>

          <FooterColumn title="Produto">
            <FooterLink href="/produto">Visão geral</FooterLink>
            <FooterLink href="/para-quem-e">Para quem é</FooterLink>
            <FooterLink href="/contato">Demonstração</FooterLink>
          </FooterColumn>

          <FooterColumn title="Institucional">
            <FooterLink href="/sobre">Sobre</FooterLink>
            <FooterLink href="/contato">Contato</FooterLink>
            <FooterLink href="/politica-de-privacidade">Política de privacidade</FooterLink>
            <FooterLink href="/termos-de-uso">Termos de uso</FooterLink>
          </FooterColumn>

          <FooterColumn title="Acesso">
            <FooterLink href="/entrar">Entrar</FooterLink>
            <FooterLink href="mailto:contato@prumum.com">contato@prumum.com</FooterLink>
          </FooterColumn>
        </div>

        <div className="mt-16 flex flex-col justify-between gap-4 border-t border-[var(--color-border-default)] pt-8 md:flex-row md:items-center">
          <p className="technical-label">
            © {new Date().getFullYear()} Prumum — Todos os direitos reservados
          </p>
          <p className="technical-label">Feito em Recife, Pernambuco</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="technical-label">{title}</p>
      <ul className="mt-4 flex flex-col gap-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="text-[14px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
      >
        {children}
      </Link>
    </li>
  );
}
