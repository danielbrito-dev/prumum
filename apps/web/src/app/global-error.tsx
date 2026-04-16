'use client';

import { useEffect } from 'react';

/**
 * Global error — captura erros no próprio root layout.
 * Precisa ser auto-contido (renderiza <html> e <body>) porque o layout raiz
 * falhou. Não usa SiteHeader/SiteFooter nem tokens.css (pode ter falhado).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('[prumum/web] global error:', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          fontFamily:
            "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          backgroundColor: '#F7F6F2',
          color: '#1F2937',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px',
        }}
      >
        <div style={{ maxWidth: '520px', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '24px',
            }}
          >
            <span
              style={{
                height: '1px',
                width: '32px',
                background: '#B54747',
              }}
            />
            <p
              style={{
                fontSize: '11px',
                fontWeight: 500,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: '#B54747',
                margin: 0,
              }}
            >
              Erro crítico
            </p>
          </div>

          <h1
            style={{
              fontSize: '36px',
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.015em',
              margin: '0 0 20px',
            }}
          >
            Algo saiu de prumo.
          </h1>
          <p
            style={{
              fontSize: '16px',
              lineHeight: 1.6,
              color: '#667085',
              margin: '0 0 32px',
            }}
          >
            A aplicação encontrou um erro crítico. Tente recarregar a página. Se o
            problema persistir, escreva para contato@prumum.com.
          </p>

          {error.digest && (
            <p
              style={{
                fontSize: '12px',
                fontFamily: "'Geist Mono', ui-monospace, Menlo, monospace",
                color: '#98A2B3',
                background: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '10px',
                padding: '8px 12px',
                display: 'inline-block',
                marginBottom: '24px',
              }}
            >
              ref: {error.digest}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                height: '44px',
                padding: '0 20px',
                borderRadius: '10px',
                background: '#2F3A4A',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Tentar novamente
            </button>
            <a
              href="/"
              style={{
                height: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0 20px',
                borderRadius: '10px',
                background: 'transparent',
                color: '#1F2937',
                border: '1px solid #E5E7EB',
                fontSize: '14px',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Voltar para a home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
