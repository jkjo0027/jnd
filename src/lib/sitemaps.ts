import type { MetadataRoute } from 'next';
import { contentLastmod } from '@/lib/lastmod';
import { publicRecords } from '@/lib/registry';
import { priorityCaseLocation, priorityCore, priorityRegionName, priorityRegionRecords, prioritySitemapPath, priorityTier } from './priority-regions';
import { serpImage } from './serp-image';
import { abs } from '@/lib/site';
import { livePages } from '@/lib/server/content';
import { visibleTopicHubs } from '@/content/field-topics';
import { topicGuidePath, topicHubPath } from '@/lib/seo-quality-gate';

export const SITEMAP_INDEX_PATH = '/sitemap-index.xml';
const groups = ['services', 'areas', 'cases', 'guides', 'equipment'] as const;
type Group = (typeof groups)[number];
type Entry = MetadataRoute.Sitemap[number];

function sitemapImage(path: string) {
  const image = serpImage(path);
  if (image) return abs(image.square);
  return /^\/cases\/cs-\d{8}-[a-f0-9]{8}\/$/u.test(path)
    ? abs(`/case-search-image/${path.split('/')[2]}/square.png`) : undefined;
}

function groupFor(path: string, type: string): Group {
  if (type === 'region-service' || type === 'local-area' || type === 'region' || path.startsWith('/areas/')) return 'areas';
  if (path.startsWith('/cases/')) return 'cases';
  if (path.startsWith('/guides/') || path.startsWith('/handbook/')) return 'guides';
  if (path.startsWith('/equipment/')) return 'equipment';
  return 'services';
}

export async function sitemapPages(group?: Group): Promise<MetadataRoute.Sitemap> {
  const entries = new Map<string, { page: Entry; group: Group }>();
  const published = await livePages();
  for (const record of publicRecords()) {
    const url = abs(record.path);
    entries.set(url, { group: groupFor(record.path, record.type), page: {
      url,
      lastModified: contentLastmod(record),
      images: [sitemapImage(record.path)].filter((src): src is string => !!src),
      changeFrequency: record.type === 'core' ? 'weekly' : 'monthly',
      priority: record.path === '/' ? 1 : record.type === 'core' ? 0.8 : 0.6,
    } });
  }
  for (const record of published) {
    if (!record.path) continue;
    const url = abs(record.path);
    if (entries.has(url)) continue;
    entries.set(url, { group: groupFor(record.path, record.type), page: {
      url, lastModified: new Date(record.updatedAt),
      images: [sitemapImage(record.path), ...(record.photos ?? []).flatMap(photo => photo.sizes.length ? [abs(`/uploads/${photo.id}-${Math.max(...photo.sizes)}.webp`)] : [])].filter((src): src is string => !!src), changeFrequency: 'monthly', priority: 0.6,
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

function xmlResponse(root: 'sitemapindex' | 'urlset', entries: string[], images = false) {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="${namespace}"${images ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>\n${entries.join('\n')}\n</${root}>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}

export function sitemapIndex() {
  return xmlResponse('sitemapindex', [...groups.map(group => `/sitemap-${group}.xml`), prioritySitemapPath]
    .map(path => `  <sitemap><loc>${abs(path)}</loc></sitemap>`));
}

export async function sitemapGroup(group: Group) {
  return xmlResponse('urlset', (await sitemapPages(group)).map(page => {
    const lastmod = page.lastModified instanceof Date ? page.lastModified.toISOString() : page.lastModified;
    return `  <url><loc>${escapeXml(page.url)}</loc><lastmod>${lastmod}</lastmod><changefreq>${page.changeFrequency}</changefreq><priority>${page.priority}</priority></url>`;
  }));
}


export async function prioritySitemap() {
  const published = await livePages();
  const caseRegions = new Map([['/cases/c1/', '용인'], ['/cases/c4/', '동탄']]);
  for (const record of publicRecords().filter(record => record.type === 'case')) {
    const place = priorityCaseLocation({ title: record.primaryIntent });
    if (place) caseRegions.set(record.path, place.region.name);
  }
  for (const page of published.filter(page => page.type === 'case')) {
    const place = priorityCaseLocation(page);
    if (place) caseRegions.set(page.path, place.region.name);
  }
  const paths = [...priorityCore, ...priorityRegionRecords().map(record => record.path), ...publicRecords().filter(record => record.type === 'local-area' && /^\/areas\/coverage\/(?:용인시|수원시)\/[^/]+구\/$/u.test(record.path)).map(record => record.path), ...caseRegions.keys()];
  const chosen = [...new Set<string>(paths)].sort((a, b) => priorityTier(a) - priorityTier(b));
  const entries = new Map((await sitemapPages()).map(item => [item.url, item]));
  return xmlResponse('urlset', chosen.flatMap(path => {
    const page = entries.get(abs(path));
    if (!page) return [];
    const updated = page.lastModified instanceof Date ? page.lastModified.toISOString() : page.lastModified;
    const image = sitemapImage(path);
    const region = priorityRegionName(path) ?? caseRegions.get(path) ?? '공통';
    return [`  <url><!-- priority:${priorityTier(path)} region:${region} --><loc>${escapeXml(page.url)}</loc><lastmod>${updated}</lastmod>${image
      ? `<image:image><image:loc>${escapeXml(image)}</image:loc></image:image>` : ''}</url>`];
  }), true);
}
