'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'prumum.cookie-consent.v1';

type Choice = 'accepted' | 'rejected';

/**
 * Banner de consentimento de cookies — LGPD.
 *
 * Aparece na primeira visita, abaixo do viewport, com CTAs para aceitar ou
 * recusar cookies opcionais (analytics/marketing). Essenciais sempre ativos.
 *
 * Persiste a escolha em localStorage e não reaparece após decisão.
 * No futuro, integrar com disparo de scripts de analytics conforme o valor.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const choice = window.localStorage.getItem(STORAGE_KEY);
      if (!choice) {
        // pequeno atraso para evitar competir com o load do hero
        const t = setTimeout(() => setVisible(true), 800);
        return () => clearTimeout(t);
      }
    } catch {
      // localStorage indisponível (modo privado, iframe restrito, etc.) → não mostra
    }
  }, []);

  function persist(choice: Choice) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ choice, at: new Date().toISOString() }),
      );
    } catch {
      // sem-op; escolha vale para sessão atual
    }
    // Ponto de integração futura — disparar ou bloquear trackers aqui.
    if (choice === 'accepted') {
      window.dispatchEvent(new CustomEvent('prumum:cookies-accepted'));
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Consentimento de cookies"
      className="fixed inset-x-4 bottom-4 z-50 flex justify-center md:inset-x-auto md:left-1/2 md:bottom-6 md:-translate-x-1/2"
    >
      <div
        className="pointer-events-auto w-full max-w-[720px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 480ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-6 md:p-6">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 text-[var(--color-brand-accent)]"
              >
                <path
                  d="M12 3a9 9 0 1 0 9 9 5 5 0 0 1-5-5 4 4 0 0 1-4-4z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <circle cx="9" cy="13" r="1" fill="currentColor" />
                <circle cx="13" cy="16" r="1" fill="currentColor" />
                <circle cx="16" cy="11" r="1" fill="currentColor" />
              </svg>
            </div>

            <div className="min-w-0">
              <p className="technical-label">Cookies</p>
              <p className="mt-1 text-[14px] leading-[1.55] text-[var(--color-text-primary)]">
                Usamos cookies essenciais e, com sua autorização, analíticos para
                entender e melhorar o uso do site.{' '}
                <Link
                  href="/politica-de-privacidade#cookies"
                  className="text-[var(--color-text-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--color-brand-accent)]"
                >
                  Saiba mais
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="flex shrink-0 gap-2 md:ml-auto">
            <button
              type="button"
              onClick={() => persist('rejected')}
              className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 text-[13.5px] font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border-strong)]"
            >
              Recusar opcionais
            </button>
            <button
              type="button"
              onClick={() => persist('accepted')}
              className="group inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-[13.5px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)]"
            >
              Aceitar
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5">
                <path
                  d="M3 6h6M6.5 3.5l2.5 2.5-2.5 2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
