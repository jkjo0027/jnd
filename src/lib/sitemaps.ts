import type { MetadataRoute } from 'next';
import { contentLastmod } from '@/lib/lastmod';
import { publicRecords } from '@/lib/registry';
import { abs } from '@/lib/site';
import { livePages } from '@/lib/server/content';
import { visibleTopicHubs } from '@/content/field-topics';
import { topicGuidePath, topicHubPath } from '@/lib/seo-quality-gate';

export const SITEMAP_INDEX_PATH = '/sitemap-index.xml';
const groups = ['services', 'areas', 'cases', 'guides', 'equipment'] as const;
type Group = (typeof groups)[number];
type Entry = MetadataRoute.Sitemap[number];

function groupFor(path: string, type: string): Group {
  if (type === 'region-service' || type === 'local-area' || type === 'region' || path.startsWith('/areas/')) return 'areas';
  if (path.startsWith('/cases/')) return 'cases';
  if (path.startsWith('/guides/') || path.startsWith('/handbook/')) return 'guides';
  if (path.startsWith('/equipment/')) return 'equipment';
  return 'services';
}

export async function sitemapPages(group?: Group): Promise<MetadataRoute.Sitemap> {
  const entries = new Map<string, { page: Entry; group: Group }>();
  for (const record of publicRecords()) {
    const url = abs(record.path);
    entries.set(url, { group: groupFor(record.path, record.type), page: {
      url,
      lastModified: contentLastmod(record),
      changeFrequency: record.type === 'core' ? 'weekly' : 'monthly',
      priority: record.path === '/' ? 1 : record.type === 'core' ? 0.8 : 0.6,
    } });
  }
  for (const record of await livePages()) {
    if (!record.path) continue;
    const url = abs(record.path);
    if (entries.has(url)) continue;
    entries.set(url, { group: groupFor(record.path, record.type), page: {
      url, lastModified: new Date(record.updatedAt), changeFrequency: 'monthly', priority: 0.6,
    } });
  }
  if (!group || group === 'guides') {
    for (const hub of visibleTopicHubs()) {
      const dates = hub.guides.map(guide => Math.max(Date.parse(guide.updatedAt), Date.parse(guide.publishedAt!)));
      const hubUrl = abs(topicHubPath(hub.slug));
      entries.set(hubUrl, { group: 'guides', page: { url: hubUrl, lastModified: new Date(Math.max(...dates)) } });
      hub.guides.forEach((guide, index) => {
        const url = abs(topicGuidePath(hub.slug, guide.slug));
        entries.set(url, { group: 'guides', page: { url, lastModified: new Date(dates[index]) } });
      });
    }
  }
  return [...entries.values()].filter(entry => !group || entry.group === group).map(entry => entry.page);
}

const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const escapeXml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function xmlResponse(root: 'sitemapindex' | 'urlset', entries: string[]) {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="${namespace}">\n${entries.join('\n')}\n</${root}>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}

export function sitemapIndex() {
  return xmlResponse('sitemapindex', groups.map(group =>
    `  <sitemap><loc>${abs(`/sitemap-${group}.xml`)}</loc></sitemap>`));
}

export async function sitemapGroup(group: Group) {
  return xmlResponse('urlset', (await sitemapPages(group)).map(page => {
    const lastmod = page.lastModified instanceof Date ? page.lastModified.toISOString() : page.lastModified;
    return `  <url><loc>${escapeXml(page.url)}</loc><lastmod>${lastmod}</lastmod><changefreq>${page.changeFrequency}</changefreq><priority>${page.priority}</priority></url>`;
  }));
}
