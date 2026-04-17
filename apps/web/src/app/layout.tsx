import type { Metadata } from 'next';
import { Inter, Manrope, Geist_Mono } from 'next/font/google';
import { TrpcProvider } from '@/lib/trpc/provider';
import { CookieBanner } from '@/components/site/cookie-banner';
import { ConsentAwareAnalytics } from '@/components/site/analytics';
import { siteConfig } from '@/lib/site-config';
import './globals.css';

const gaId = process.env.NEXT_PUBLIC_GA_ID;

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: 'Prumum | Software para Escritórios de Arquitetura',
    template: '%s · Prumum',
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name }],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: siteConfig.name,
    url: siteConfig.siteUrl,
    title: 'Prumum | Software para Escritórios de Arquitetura',
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prumum | Software para Escritórios de Arquitetura',
    description: siteConfig.description,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${manrope.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('prumum-theme')||'system';var d=t==='system'?window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light':t;document.documentElement.setAttribute('data-theme',d)}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <TrpcProvider>{children}</TrpcProvider>
        <CookieBanner />
        {gaId && <ConsentAwareAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
