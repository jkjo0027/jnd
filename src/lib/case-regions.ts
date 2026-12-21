import { legalPlaces } from '@/content/legal-places';
import { priorityLocalities } from '@/lib/priority-localities';
import { priorityRegionName } from '@/lib/priority-regions';
import { CITIES, SEOUL_GU_RID } from '@/content/site-data';
import { coverageAreas } from './coverage-areas';
import { baseRegions, publicRecords } from '@/lib/registry';
import { neighborhoodsFor } from '@/content/local-neighborhoods';
import { districtsFor } from '@/content/district-service';
import { cityLink, cityAnchor, regionLink, guLink } from '@/lib/links';

const areaName = (name: string) => name.replace(/(?:특별자치시|광역시|특별시|시|군)$/u, '');

type CaseLocation = {
  area: string; areaHref?: string; placePath?: string;
  parentPaths?: string[]; regionId?: string; province?: 'seoul' | 'gyeonggi';
};
const seoul: CaseLocation = { area: '서울', areaHref: '/areas/seoul/', province: 'seoul' };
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
const cityPattern = new RegExp(`(?:^|[^가-힣])(${cityNames})(?=특례시|특별시|특별자치시|광역시|[시군](?:[^가-힣]|자동문|$)|자동문|[^가-힣]|$)`, 'gu');
const areaOptions = new Map<string, { path: string; label: string }[]>();

for (const record of publicRecords()) {
  const [, city, locality, rest] = record.path.split('/');
  const location = byArea.get(city);
  if (location?.province !== 'gyeonggi' || !locality || rest) continue;
  if (!byPath.has(record.path)) {
    const place = legalPlaces(city).find(item => item.slug === locality);
    const official = priorityLocalities(city)[locality];
    const local = neighborhoodsFor(location.regionId!).find(item => item.name === locality);
    const district = districtsFor(location.regionId!).find(item => item.name === locality);
    const cityInfo = CITIES.find(item => item.regionId === location.regionId);
    const gu = official?.gu || place?.gu || district?.gu || (local?.group.endsWith('구') ? local.group : undefined)
      || cityInfo?.gus.find(group => group.g.endsWith('구') && group.d.includes(locality))?.g;
    const parents = [...new Set([
      ...(gu && gu !== locality && cityInfo ? [guLink(cityInfo, gu).href] : []),
      ...((official?.admins ?? place?.admins)?.length === 1 ? (official?.admins ?? place!.admins).filter(name => name !== locality).map(name => `/${city}/${name}/`) : []),
    ])];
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

for (const city of CITIES.filter(city => !city.regionId && city.p !== '서울')) {
  const location = byArea.get(areaName(city.c));
  if (location) byPath.set('/areas/#' + cityAnchor(city.c), location);
}
for (const entry of coverageAreas) {
  const city = entry.city.p === '서울' ? seoul : byArea.get(areaName(entry.city.c));
  if (!city || entry.path === city.areaHref) continue;
  const rid = entry.city.p === '서울' && entry.group ? SEOUL_GU_RID[entry.group] : city.regionId;
  const parents = entry.groupPath && entry.groupPath !== entry.cityPath ? [entry.groupPath] : [];
  byPath.set(entry.path, { ...city, regionId: rid, placePath: entry.path, parentPaths: parents });
  const list = areaOptions.get(city.area) ?? [];
  if (!list.some(item => item.path === entry.path)) list.push({ path: entry.path, label: entry.name });
  areaOptions.set(city.area, list);
}

for (const location of byPath.values()) {
  if (location.parentPaths) location.parentPaths = location.parentPaths.filter(path => byPath.has(path));
}

const parentLocations = new Set([...byPath.values()].flatMap(location => location.parentPaths ?? []));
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
  region?: { rid: string | null } | null; keyword?: { keyword: string; intent: string } | null;
  summary?: string; body?: string; related?: string[];
}): CaseLocation {
  const assigned = page.caseArea ? byPath.get(page.caseArea) : undefined;
  const linked = page.hub ? byPath.get(page.hub) : undefined;
  const recorded = page.region ? caseRegionLocation(page.region.rid) : undefined;
  const selected = assigned ?? linked ?? (recorded?.areaHref ? recorded : undefined);
  if (selected?.placePath && !parentLocations.has(selected.placePath)) return selected;
  const sources = [`${page.keyword?.keyword ?? ''} ${page.keyword?.intent ?? ''}`, `${page.title} ${page.fields?.place ?? ''}`, `${page.summary ?? ''} ${page.body ?? ''}`].map(value => value.normalize('NFC'));
  function cityIn(words: string): CaseLocation | undefined {
    const named = [...new Set([...words.matchAll(cityPattern)].map(match => match[1].replaceAll(/\s+/gu, '')).map(name => name === '동탄' ? '화성' : name))];
    if (named.length) return named.length === 1 ? byArea.get(named[0]) : undefined;
    const districts = baseRegions.filter(r => r.province === 'seoul' && matches(words.replace(/서울특별시|서울시|서울(?=[가-힣]+구)/gu, '서울 '), r.name));
    return districts.length === 1 ? seoul : undefined;
  }
  function matches(words: string, name: string) {
    return new RegExp(`(?:^|[^가-힣])(?:${name})(?=[^가-힣]|자동문|$)`, 'u').test(words);
  }
  const relatedLocations = (page.related ?? []).map(path => byPath.get(path)).filter((location): location is CaseLocation => !!location);
  const relatedCities = new Set(relatedLocations.map(location => location.area));
  const city = selected ?? sources.map(cityIn).find(Boolean)
    ?? (relatedCities.size === 1 ? relatedLocations[0] : undefined);
  if (!city) return { area: '지역 미공개' };
  let fallback = city;
  for (const words of sources) {
    const namedCity = cityIn(words);
    if (namedCity && namedCity.area !== city.area) continue;
    const locationWords = words.replace(/서울특별시|서울시|서울(?=[가-힣]+구)/gu, '서울 ');
    const district = city.area === '서울' ? baseRegions.find(r => r.province === 'seoul' && matches(locationWords, r.name)) : undefined;
    const possible = (areaOptions.get(city.area) ?? []).filter(({ label, path }) => {
      if (fallback.placePath && parentLocations.has(fallback.placePath) && path !== fallback.placePath && !byPath.get(path)?.parentPaths?.includes(fallback.placePath)) return false;
      if (district && byPath.get(path)?.regionId !== district.regionId) return false;
      const name = label.replace(/^동탄구-/u, '');
      const prior = name === '여울동' ? '|오산동' : name === '양지읍' ? '|양지면' : '';
      return matches(locationWords, name + prior);
    }).map(({ path }) => byPath.get(path)!);
    // A named dong and its named district refer to one location, but two unrelated dongs are ambiguous.
    const specific = possible.filter(location => !possible.some(other => other.parentPaths?.includes(location.placePath!)));
    if (specific.length === 1) {
      const match = specific[0];
      // A district keyword establishes the search area. A later title or field may establish a more precise locality within it.
      if (!match.placePath || !parentLocations.has(match.placePath)) return match;
      fallback = match;
      continue;
    }
    if (specific.length > 1) return fallback;
    if (district) fallback = caseRegionLocation(district.regionId);
  }
  const relatedPlaces = [...new Set(relatedLocations.filter(location => location.area === city.area && (!fallback.placePath || location.parentPaths?.includes(fallback.placePath) || location.placePath === fallback.placePath)).map(location => location.placePath).filter(Boolean))];
  return relatedPlaces.length === 1 ? byPath.get(relatedPlaces[0]!)! : fallback;
}
