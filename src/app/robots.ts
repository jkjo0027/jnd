import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ['Yeti', 'NaverBot', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Applebot', '*'].map(userAgent => ({
      userAgent,
      allow: '/',
      disallow: ['/admin/', '/api/', '/preview/'],
    })),
    sitemap: [`${SITE_URL}/sitemap-index.xml`, `${SITE_URL}/sitemap.xml`],
    host: SITE_URL,
  };
}
