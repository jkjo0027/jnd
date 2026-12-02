import { sitemapGroup } from '@/lib/sitemaps';

export const dynamic = 'force-dynamic';

export function GET() {
  return sitemapGroup('equipment');
}
