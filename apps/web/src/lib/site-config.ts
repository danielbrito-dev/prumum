/**
 * Configuração compartilhada do site marketing.
 * Única fonte para siteUrl / siteName — usado em metadata, sitemap, robots, OG.
 */
export const siteConfig = {
  name: 'Prumum',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://prumum.com',
  description:
    'Organize clientes, propostas, projetos, contratos e financeiro com um software pensado para escritórios de arquitetura.',
  contactEmail: 'contato@prumum.com',
} as const;
