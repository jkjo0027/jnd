import { isPublicPath, recordByPath } from '@/lib/registry';
import { CITIES, SEOUL_GU_RID, type City } from '@/content/site-data';
import { allRegionPages } from '@/content/gen/compose';
import { gyeonggiCityPath } from '@/content/gyeonggi-paths';
import { legalPlaces } from '@/content/legal-places';

export const PROVINCE_SLUG: Record<string, 'seoul' | 'gyeonggi' | null> = { 경기: 'gyeonggi', 서울: 'seoul', 인천: null, 충청: null };
export const regionPath = (province: 'seoul' | 'gyeonggi', rid: string, service = 'repair') => {
  const path = `/areas/${province}/${rid}/${service}/`;
  const target = recordByPath(path)?.mergeTarget;
  if (service === 'install' && target) return `${target}#install`;
  return province === 'gyeonggi' && service === 'repair' ? gyeonggiCityPath(rid) ?? path : path;
};

/** 지역 대표 링크: 공개된 지역 페이지 → 없으면 광역 허브의 앵커 → 없으면 /areas/ */
export function regionLink(province: 'seoul' | 'gyeonggi' | null, rid: string | null): { href: string; published: boolean } {
  if (province && rid) {
    for (const svc of ['repair', 'install']) {
      const p = regionPath(province, rid, svc);
      if (isPublicPath(p)) return { href: p, published: true };
    }
    return { href: `/areas/${province}/#${rid}`, published: false };
  }
  return { href: '/areas/', published: false };
}
export const cityAnchor = (name: string) => 'city-' + name;
export const coveragePath = (c: City, group?: string, place?: string) =>
  '/areas/coverage/' + [c.c, group, place].filter(Boolean).join('/') + '/';

export const cityLink = (c: City) => c.regionId ? regionLink(PROVINCE_SLUG[c.p], c.regionId)
  : c.p === '서울' ? { href: '/areas/seoul/', published: true } : { href: coveragePath(c), published: false };

export function guLink(c: City, group: string) {
  if (group === '전체') return cityLink(c);
  if (c.p === '서울' && SEOUL_GU_RID[group]) return regionLink('seoul', SEOUL_GU_RID[group]);
  const hub = c.regionId && gyeonggiCityPath(c.regionId);
  const path = hub && hub + group + '/';
  const fallback = coveragePath(c, group);
  return path && isPublicPath(path) ? { href: path, published: true } : { href: fallback, published: isPublicPath(fallback) };
}

export function placeLink(c: City, group: string, name: string) {
  const hub = c.regionId && gyeonggiCityPath(c.regionId);
  if (hub) {
    const legal = legalPlaces(hub.split('/')[1]).find(place => place.name === name && place.gu === group);
    const path = hub + (legal?.slug ?? name) + '/';
    if (isPublicPath(path)) return { href: path, published: true };
  }
  return { href: coveragePath(c, group, name), published: false };
}
export const cityByName = (n: string) => CITIES.find((c) => c.c === n);
/** 공개된 지역 페이지 목록(허브·사이트맵용) */
export const publicRegionPages = () => allRegionPages().filter((r) => isPublicPath(r.path));
export const draftRegionPages = () => allRegionPages().filter((r) => !isPublicPath(r.path) && recordByPath(r.path));
