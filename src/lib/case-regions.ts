import { legalPlaces } from '@/content/legal-places';
import { priorityRegionName } from '@/lib/priority-regions';
import { CITIES } from '@/content/site-data';
import { baseRegions, publicRecords } from '@/lib/registry';
import { cityLink, regionLink } from '@/lib/links';

const areaName = (name: string) => name.replace(/(?:특별자치시|광역시|특별시|시|군)$/u, '');

type CaseLocation = {
  area: string; areaHref?: string; placePath?: string;
  parentPaths?: string[]; regionId?: string; province?: 'seoul' | 'gyeonggi';
};
const seoul = { area: '서울', areaHref: '/areas/seoul/', province: 'seoul' } as const;
const koreanCities = baseRegions.filter(r => r.province === 'gyeonggi').map(r => ({
  area: r.label, areaHref: regionLink('gyeonggi', r.regionId).href,
  regionId: r.regionId, province: 'gyeonggi' as const,
}));
const otherCities = CITIES.filter(c => !c.regionId && c.p !== '서울').map(c => ({
  area: areaName(c.c), areaHref: cityLink(c).href,
}));
const cities: CaseLocation[] = [...koreanCities, seoul, ...otherCities];
const byRegion = new Map(baseRegions.map(r => [r.regionId, r]));
const byArea = new Map(cities.map(city => [city.area, city]));
const byPath = new Map(cities.map(city => [city.areaHref!, city]));
const cityNames = [...byArea.keys(), '동탄', '경기\\s*광주'].sort((a, b) => b.length - a.length).join('|');
const cityPattern = new RegExp(`(?:^|[^가-힣])(${cityNames})(?=특례시|특별시|특별자치시|광역시|[시군](?:[^가-힣]|자동문|$)|자동문|[^가-힣]|$)`, 'u');
const areaOptions = new Map<string, { path: string; label: string }[]>();

for (const record of publicRecords()) {
  const [, city, locality, rest] = record.path.split('/');
  const location = byArea.get(city);
  if (location?.province !== 'gyeonggi' || !locality || rest) continue;
  if (!byPath.has(record.path)) {
    const place = legalPlaces(city).find(item => item.slug === locality);
    const parents = [place?.gu, ...(place?.admins ?? [])].filter(Boolean).map(name => `/${city}/${name}/`);
    if (priorityRegionName(record.path) === '동탄' && locality !== '동탄') parents.push('/화성/동탄/');
    byPath.set(record.path, { ...location, placePath: record.path, parentPaths: parents });
    const list = areaOptions.get(city) ?? [];
    list.push({ path: record.path, label: locality });
    areaOptions.set(city, list);
  }
}
for (const district of baseRegions.filter(r => r.province === 'seoul')) {
  const path = regionLink('seoul', district.regionId).href;
  if (path === seoul.areaHref) continue;
  byPath.set(path, { ...seoul, placePath: path, regionId: district.regionId });
  const list = areaOptions.get('서울') ?? [];
  list.push({ path, label: district.name });
  areaOptions.set('서울', list);
}

export const isCaseLocation = (path: string) => byPath.has(path);
export function caseLocationOptions() {
  return cities.map(city => ({
    name: city.area, hub: city.areaHref!,
    places: [...(areaOptions.get(city.area) ?? [])].sort((a, b) => a.label.localeCompare(b.label, 'ko')),
  }));
}

export function caseRegionLocation(rid?: string | null, fallback?: string): CaseLocation {
  const region = rid ? byRegion.get(rid) : undefined;
  if (region?.province === 'seoul') {
    const location = byPath.get(regionLink('seoul', region.regionId).href);
    return location ?? seoul;
  }
  return (region && byArea.get(region.label)) ?? (fallback ? byArea.get(fallback) : undefined) ?? { area: fallback || '지역 미공개' };
}

export function authoredCaseLocation(page: {
  caseArea?: string | null; hub?: string; title: string; fields?: Record<string, string>;
  region?: { rid: string | null } | null;
}): CaseLocation {
  const assigned = page.caseArea ? byPath.get(page.caseArea) : undefined;
  if (assigned) return assigned;
  const linked = page.hub ? byPath.get(page.hub) : undefined;
  if (linked?.placePath) return linked;
  const words = `${page.title} ${page.fields?.place ?? ''}`.normalize('NFC');
  const district = baseRegions.find(r => r.province === 'seoul'
    && new RegExp(`(?:^|[^가-힣])${r.name}(?=[^가-힣]|자동문|$)`, 'u').test(words));
  const name = words.match(cityPattern)?.[1].replaceAll(/\s+/gu, '');
  const named = name ? byArea.get(name === '동탄' ? '화성' : name) : undefined;
  const recorded = page.region ? caseRegionLocation(page.region.rid) : undefined;
  const city = linked ?? named ?? (recorded?.areaHref ? recorded : undefined) ?? (district ? seoul : undefined);
  if (!city) return { area: '지역 미공개' };
  if (city.area === '서울' && district) return caseRegionLocation(district.regionId);
  const locality = (areaOptions.get(city.area) ?? []).find(({ label }) => {
    const name = label.replace(/^동탄구-/u, '');
    const prior = name === '여울동' ? '|오산동' : name === '양지읍' ? '|양지면' : '';
    return new RegExp(`(?:^|[^가-힣])(?:${name}${prior})(?=[^가-힣]|자동문|$)`, 'u').test(words);
  });
  return locality ? byPath.get(locality.path)! : city;
}
