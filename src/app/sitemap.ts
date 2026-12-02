import type { MetadataRoute } from 'next';
import { sitemapPages } from '@/lib/sitemaps';

/** 기존에 등록한 전체 사이트맵과 CMS 발행 검증 경로를 함께 유지한다. */
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapPages();
}
