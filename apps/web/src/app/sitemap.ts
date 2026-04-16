import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site-config';

type Route = {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
};

const routes: Route[] = [
  { path: '/', priority: 1.0, changeFrequency: 'weekly' },
  { path: '/produto', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/para-quem-e', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/sobre', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contato', priority: 0.7, changeFrequency: 'yearly' },
  { path: '/politica-de-privacidade', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/termos-de-uso', priority: 0.2, changeFrequency: 'yearly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return routes.map(({ path, priority, changeFrequency }) => ({
    url: `${siteConfig.siteUrl}${path === '/' ? '' : path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
