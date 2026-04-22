'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@prumum/ui';
import { Reveal } from '@/components/site/reveal';
import { trpc } from '@/lib/trpc/client';

/* ── helpers ─────────────────────────────────────────────── */

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDatePtBr(iso: string): string {
  const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const d = new Date(iso + 'T12:00:00');
  return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: 'PIX',
  boleto: 'Boleto',
  transferencia: 'Transferência bancária',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  outro: 'Outro',
};

/* ── number-to-words em PT-BR (R$ até 999.999,99) ─────── */

const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
const DEZ_A_DEZENOVE = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

function under1000ToWords(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'cem';

  const c = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];

  if (c > 0) parts.push(CENTENAS[c] ?? '');

  if (rem > 0) {
    if (rem < 10) {
      parts.push(UNIDADES[rem] ?? '');
    } else if (rem < 20) {
      parts.push(DEZ_A_DEZENOVE[rem - 10] ?? '');
    } else {
      const d = Math.floor(rem / 10);
      const u = rem % 10;
      if (u === 0) {
        parts.push(DEZENAS[d] ?? '');
      } else {
        parts.push(`${DEZENAS[d]} e ${UNIDADES[u]}`);
      }
    }
  }

  return parts.join(' e ');
}

function integerToWords(n: number): string {
  if (n === 0) return 'zero';
  if (n < 1000) return under1000ToWords(n);

  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;

  let thousandsWord: string;
  if (thousands === 1) {
    thousandsWord = 'mil';
  } else {
    thousandsWord = `${under1000ToWords(thousands)} mil`;
  }

  if (rest === 0) return thousandsWord;

  // Conector "e" ou vírgula: "e" quando o resto é < 100 ou é múltiplo de 100
  const needsE = rest < 100 || rest % 100 === 0;
  return needsE ? `${thousandsWord} e ${under1000ToWords(rest)}` : `${thousandsWord}, ${under1000ToWords(rest)}`;
}

export function numberToBRLWords(value: number): string {
  const rounded = Math.round(value * 100);
  const reais = Math.floor(rounded / 100);
  const centavos = rounded % 100;

  const parts: string[] = [];

  if (reais > 0) {
    const reaisWord = integerToWords(reais);
    parts.push(`${reaisWord} ${reais === 1 ? 'real' : 'reais'}`);
  }

  if (centavos > 0) {
    const centavosWord = integerToWords(centavos);
    const cLabel = centavos === 1 ? 'centavo' : 'centavos';
    if (parts.length > 0) {
      parts.push(`e ${centavosWord} ${cLabel}`);
    } else {
      parts.push(`${centavosWord} ${cLabel}`);
    }
  }

  if (parts.length === 0) return 'zero real';
  return parts.join(' ');
}

/* ── page ────────────────────────────────────────────────── */

export default function ReciboPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const autoPrint = searchParams?.get('autoprint') === '1';

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: company } = trpc.companies.get.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: receipt, isLoading, error } = trpc.receipts.get.useQuery(
    { id, companyId: companyId! },
    { enabled: !!companyId && !!id },
  );

  function handlePrint() {
    window.print();
  }

  // Auto-print quando abrir com ?autoprint=1
  useEffect(() => {
    if (autoPrint && receipt && company) {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
  }, [autoPrint, receipt, company]);

  if (!companyId || isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[800px] flex-col gap-4">
        <div className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-bg-surface-subtle)]" />
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="mx-auto flex w-full max-w-[800px] flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
        <p className="text-[15px] text-[var(--color-text-secondary)]">
          Recibo não encontrado.
        </p>
        <Link
          href="/painel/financeiro/contas-a-receber"
          className="text-[13px] font-medium text-[var(--color-brand-primary)] hover:underline"
        >
          Voltar para contas a receber
        </Link>
      </div>
    );
  }

  const amount = Number(receipt.amount);
  const extenso = numberToBRLWords(amount);
  const paddedNumber = String(receipt.number).padStart(3, '0');

  return (
    <>
      {/* Print styles — copiadas do padrão do contrato */}
      <style>{`
        @media print {
          html, body, [data-theme="dark"] {
            --color-bg-surface: #ffffff !important;
            --color-bg-surface-subtle: #f9fafb !important;
            --color-text-primary: #1a1a1a !important;
            --color-text-secondary: #4b5563 !important;
            --color-text-tertiary: #6b7280 !important;
            --color-text-inverse: #ffffff !important;
            --color-border-default: #e5e7eb !important;
            --color-border-strong: #d1d5db !important;
            color-scheme: light !important;
          }

          body * { visibility: hidden !important; }
          nav, aside, header, footer,
          [role="complementary"], [role="banner"],
          .no-print { display: none !important; }

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
          }

          #receipt-print,
          #receipt-print * {
            visibility: visible !important;
          }
          #receipt-print {
            display: block !important;
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            color: #1a1a1a !important;
            background: #fff !important;
            box-shadow: none !important;
            overflow: visible !important;
            z-index: 99999 !important;
          }

          #receipt-print .receipt-header-bg {
            background: #2F3A4A !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #receipt-print .receipt-accent {
            color: #C47A5A !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #receipt-print .value-card {
            background: var(--color-chip-accent-bg) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #receipt-print .party-icon {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #receipt-print .signature-line {
            border-top: 1px solid #1a1a1a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          @page {
            margin: 10mm 0 8mm 0;
            size: A4;
          }
          @page :first {
            margin-top: 0;
          }
        }
      `}</style>

      <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
        {/* Navegação (não imprime) */}
        <div className="no-print">
          <Reveal>
            <div className="flex items-center justify-between">
              <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
                <Link href="/painel/financeiro" className="hover:text-[var(--color-text-primary)]">Financeiro</Link>
                <span>/</span>
                <Link href="/painel/financeiro/contas-a-receber" className="hover:text-[var(--color-text-primary)]">Contas a receber</Link>
                <span>/</span>
                <span className="text-[var(--color-text-secondary)]">Recibo nº {paddedNumber}</span>
              </nav>
              <div className="flex items-center gap-2">
                <Button onClick={handlePrint}>
                  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                    <path d="M4 6V1h8v5M4 12H2V7h12v5h-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="4" y="10" width="8" height="5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                  </svg>
                  Imprimir
                </Button>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Recibo */}
        <Reveal delay={40}>
          <div
            id="receipt-print"
            className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]"
          >
            {/* Header com fundo escuro + logo */}
            <div className="receipt-header-bg relative overflow-hidden bg-[var(--color-brand-primary)] px-6 py-8 sm:px-10 sm:py-10">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />
              <div className="pointer-events-none absolute -left-8 bottom-0 h-24 w-24 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />

              <div className="relative flex items-start gap-4">
                {company?.logo_url && (
                  <div className="shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={company.logo_url} alt={company.name} className="h-14 w-14 object-contain" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {company && (
                    <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/60">
                      {company.name}
                    </p>
                  )}
                  <h2 className="mt-2 font-[var(--font-display)] text-[26px] font-bold leading-tight text-white sm:text-[32px]">
                    RECIBO Nº {paddedNumber}
                  </h2>
                  <p className="receipt-accent mt-1.5 text-[13px] font-medium" style={{ color: 'var(--color-brand-accent)' }}>
                    Emitido em {formatDatePtBr(receipt.emitted_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Partes: De | Para */}
            <div className="grid grid-cols-1 gap-px border-b border-[var(--color-border-default)] bg-[var(--color-border-default)] sm:grid-cols-2">
              {/* De (escritório) */}
              <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <div className="party-icon flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand-primary)]">
                    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                      <path d="M2 12h10M4 12V6l3-2.5L10 6v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 12V9h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">De</span>
                </div>
                {company && (
                  <>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{company.name}</p>
                    {company.cnpj && <p className="text-[12px] text-[var(--color-text-secondary)]">CNPJ: {company.cnpj}</p>}
                    {(company.address_street || company.address_city) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[company.address_street, company.address_number, company.address_neighborhood, company.address_city, company.address_state].filter(Boolean).join(', ')}
                        {company.address_zip && ` — CEP: ${company.address_zip}`}
                      </p>
                    )}
                    {(company.phone || company.email) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[company.phone, company.email].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Para (pagador) */}
              <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <div className="party-icon flex h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }}>
                    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M2.5 13c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">Para</span>
                </div>
                <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{receipt.payer_name}</p>
                {receipt.payer_document && (
                  <p className="text-[12px] text-[var(--color-text-secondary)]">
                    CPF/CNPJ: {receipt.payer_document}
                  </p>
                )}
              </div>
            </div>

            {/* Valor (destaque central) */}
            <div className="border-b border-[var(--color-border-default)] px-6 py-8 sm:px-10 sm:py-10">
              <div className="value-card mx-auto flex max-w-[560px] flex-col items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--color-brand-accent)]/10 px-6 py-8 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--color-text-tertiary)]">
                  Valor recebido
                </span>
                <span className="font-[var(--font-display)] text-[36px] font-bold leading-tight text-[var(--color-text-primary)] sm:text-[44px]">
                  {formatCurrency(amount)}
                </span>
                <span className="text-[13px] italic text-[var(--color-text-secondary)]">
                  ({extenso})
                </span>
              </div>
            </div>

            {/* Declaração formal — padrão brasileiro de recibo */}
            <div className="border-b border-[var(--color-border-default)] px-6 py-6 sm:px-10">
              <p className="text-[13.5px] leading-[1.9] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-body)', textAlign: 'justify' }}>
                Recebi de{' '}
                <strong>{receipt.payer_name}</strong>
                {receipt.payer_document && <>, portador(a) do CPF/CNPJ nº <strong>{receipt.payer_document}</strong></>}
                , a importância de{' '}
                <strong>{formatCurrency(amount)}</strong>{' '}
                (<em>{extenso}</em>)
                {receipt.reference && <>, referente a <strong>{receipt.reference}</strong></>}
                {receipt.payment_method && <>, recebido via <strong>{PAYMENT_METHOD_LABELS[receipt.payment_method] ?? receipt.payment_method}</strong></>}
                .
              </p>
              <p className="mt-3 text-[13.5px] leading-[1.9] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-body)' }}>
                Para clareza do exposto e validade de direito, firmo o presente recibo, dando plena, rasa e geral quitação pelo valor acima mencionado.
              </p>
            </div>

            {/* Detalhes adicionais (data + observações) */}
            {receipt.notes && (
              <div className="flex flex-col gap-2 border-b border-[var(--color-border-default)] px-6 py-5 sm:px-10">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">
                  Observações
                </span>
                <p className="text-[13px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {receipt.notes}
                </p>
              </div>
            )}

            {/* Cidade + data (padrão BR) */}
            <div className="px-6 py-6 text-right sm:px-10">
              <p className="text-[13.5px] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-body)' }}>
                {company?.address_city
                  ? <>{company.address_city}{company.address_state ? `/${company.address_state}` : ''}, {formatDatePtBr(receipt.emitted_at)}</>
                  : formatDatePtBr(receipt.emitted_at)}
              </p>
              {!company?.address_city && (
                <p className="no-print mt-1 text-[11px] text-[var(--color-warning-600)]">
                  Cadastre o endereço da empresa em Configurações → Endereço para aparecer a cidade.
                </p>
              )}
            </div>

            {/* Assinatura */}
            <div className="px-6 pb-10 pt-4 sm:px-10 sm:pb-12">
              <div className="mx-auto max-w-[420px] pt-10 text-center">
                <div className="signature-line mb-2 border-t border-[var(--color-text-primary)]" />
                <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {company?.name ?? 'Emissor'}
                </p>
                {company?.cnpj && (
                  <p className="text-[12px] text-[var(--color-text-tertiary)]">
                    CNPJ: {company.cnpj}
                  </p>
                )}
              </div>
            </div>

            {/* Footer: info da empresa */}
            <div className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-6 py-4 sm:px-10">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-text-tertiary)]">
                <span>
                  Recibo nº {paddedNumber} · Emitido em {formatDatePtBr(receipt.emitted_at)}
                </span>
                {company && (
                  <span>
                    {company.name}
                    {company.cnpj && ` · CNPJ ${company.cnpj}`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  );
}
