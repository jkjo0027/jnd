import { publicRecords } from './registry';

export const priorityRegions = [
  { name: '평택', city: '평택', hub: '/평택/', featured: ['포승읍', '장당동', '비전동', '고덕동', '세교동'] },
  { name: '동탄', city: '화성', hub: '/화성/동탄/', featured: ['반송동', '청계동', '영천동', '여울동', '동탄구-능동'] },
  { name: '수원', city: '수원', hub: '/수원/', featured: ['영통동', '망포동', '인계동', '이의동', '호매실동'] },
  { name: '용인', city: '용인', hub: '/용인/', featured: ['양지읍', '죽전동', '동백동', '상현동', '역북동'] },
] as const;

const dongtanLegalNames = new Set([
  '동탄구', '동탄구-능동', '반송동', '석우동', '청계동', '영천동', '여울동', '목동',
  '산척동', '방교동', '송동', '신동', '장지동', '중동', '금곡동',
]);
export const priorityCore = ['/', '/areas/', '/areas/gyeonggi/', '/faq/', '/cases/'] as const;
export const prioritySitemapPath = '/sitemap-priority-regions.xml';

type Region = (typeof priorityRegions)[number];
const currentName = (slug: string) => slug.replace(/^동탄구-/u, '');
const legacyName: Record<string, string> = { 여울동: '오산동', 양지읍: '양지면' };
function regionForPath(path: string) {
  const [, city, slug] = path.split('/');
  return priorityRegions.find(region => region.city === city
    && (city !== '화성' || path === region.hub || dongtanLegalNames.has(slug) || /^동탄[1-9]동$/u.test(slug)));
}

const regionalPages = publicRecords().flatMap(record => {
  const region = regionForPath(record.path);
  if (!region) return [];
  const slug = record.path.split('/')[2];
  return [{ record, region, path: record.path, label: currentName(slug) || region.name }];
});
const byPath = new Map(regionalPages.map(page => [page.path, page]));

export function priorityDirectory(region: Region) {
  return regionalPages.filter(page => page.region === region && page.path !== region.hub)
    .sort((a, b) => a.label.localeCompare(b.label, 'ko') || a.path.localeCompare(b.path));
}

export const priorityFeatured = (region: Region) => region.featured.flatMap(slug => {
  const path = `/${region.city}/${slug}/`;
  const page = byPath.get(path);
  return page ? [{ path, label: page.label }] : [];
});

export function priorityLocationOptions() {
  return priorityRegions.map(region => ({
    name: region.name, hub: region.hub,
    places: priorityDirectory(region).map(({ path, label }) => ({ path, label })),
  }));
}

export const isPriorityRegionPath = (path: string) => byPath.has(path);
export const priorityRegionName = (path: string) => byPath.get(path)?.region.name;
export const priorityTier = (path: string) => {
  if (priorityCore.some(core => core === path)) return 1;
  const page = byPath.get(path);
  if (!page) return 3;
  const slug = path.split('/')[2];
  return page.region.hub === path || page.region.featured.some(name => slug === name) ? 1 : 2;
};
export const priorityRegionRecords = () => regionalPages.map(page => page.record);

export function priorityCaseLocation({ caseArea, hub, title, fields }: {
  caseArea?: string | null; hub?: string; title: string; fields?: Record<string, string>;
}) {
  const explicit = caseArea ? byPath.get(caseArea) : undefined;
  if (explicit) return { region: explicit.region, path: explicit.path === explicit.region.hub ? null : explicit.path };
  const linked = hub ? byPath.get(hub) : undefined;
  if (linked && linked.path !== linked.region.hub) return { region: linked.region, path: linked.path };
  const words = `${title} ${fields?.place || ''}`.normalize('NFC');
  const region = linked?.region ?? priorityRegions.find(item => new RegExp(`(?:^|[^가-힣])${item.name}(?:특례시|시|구|자동문|[^가-힣]|$)`, 'u').test(words));
  if (!region) return null;
  const place = priorityDirectory(region).find(({ label }) =>
    [label, legacyName[label]].some(name => name &&
      new RegExp(`(?:^|[^가-힣])${name}(?=[^가-힣]|$)`, 'u').test(words)));
  return { region, path: place?.path ?? null };
}

export function priorityRelatedPlaces(path: string) {
  const page = byPath.get(path);
  if (!page || page.path === page.region.hub) return [];
  return priorityDirectory(page.region).filter(item => item.path !== path
    && (item.record.parent === path || item.record.parent === page.record.parent && item.record.parent !== page.region.hub))
    .slice(0, 5);
}
