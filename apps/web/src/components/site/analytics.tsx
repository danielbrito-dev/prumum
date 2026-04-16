'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'prumum.cookie-consent.v1';

/**
 * Gate de analytics. Só carrega o GA depois que o usuário aceita cookies.
 *
 * Verifica o localStorage no mount (caso o usuário já tenha aceitado em
 * sessão anterior) e escuta o evento `prumum:cookies-accepted` disparado
 * pelo CookieBanner quando ele clica em "Aceitar".
 *
 * Para opt-out posterior: limpar a chave do localStorage no devtools.
 */
export function ConsentAwareAnalytics({ gaId }: { gaId: string }) {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as { choice?: 'accepted' | 'rejected' };
        if (parsed.choice === 'accepted') setConsented(true);
      }
    } catch {
      // localStorage indisponível — não carrega analytics
    }

    const handler = () => setConsented(true);
    window.addEventListener('prumum:cookies-accepted', handler);
    return () => window.removeEventListener('prumum:cookies-accepted', handler);
  }, []);

  if (!consented) return null;
  return <GoogleAnalytics gaId={gaId} />;
}
