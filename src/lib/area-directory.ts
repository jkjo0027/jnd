import type { AreaEntry } from '@/components/AreaBrowser';
import { CITIES } from '@/content/site-data';
import { cityAnchor, cityLink, guLink, placeLink, regionLink, publicRegionPages } from '@/lib/links';
import { baseRegions, isPublicPath } from '@/lib/registry';
import { neighborhoodsFor, neighborhoodPath } from '@/content/local-neighborhoods';
import { districtsFor } from '@/content/district-service';
import { legalPlaces } from '@/content/legal-places';
import { priorityFeatured, priorityRegions } from '@/lib/priority-regions';

function gyeonggiEntries(): AreaEntry[] {
  const regions = baseRegions.filter(region => region.province === 'gyeonggi');
  const listed = CITIES.filter(city => city.p === '경기');
  const ranks = new Map(listed.map((city, i) => [city.regionId, i]));
  return regions.sort((a, b) => (ranks.get(a.regionId) ?? listed.length) - (ranks.get(b.regionId) ?? listed.length)
      || a.name.localeCompare(b.name, 'ko')).map(region => {
    const city = listed.find(item => item.regionId === region.regionId);
    const hub = regionLink('gyeonggi', region.regionId).href;
    const legal = legalPlaces(region.label);
    const places = new Map<string, { name: string; href: string; group: string }>();
    for (const place of districtsFor(region.regionId)) {
      const href = neighborhoodPath(hub, place.name);
      if (isPublicPath(href)) places.set(href, { name: place.name, href, group: place.gu || '읍·면·동' });
    }
    const priorityPaths = new Set(priorityRegions.flatMap(item => priorityFeatured(item).map(place => place.path)));
    const knownNames = new Set(city?.gus.flatMap(group => group.d) ?? []);
    for (const place of legal) {
      const href = neighborhoodPath(hub, place.slug);
      if ((knownNames.has(place.name) || priorityPaths.has(href)) && !places.has(href) && isPublicPath(href)) {
        places.set(href, { name: place.name, href, group: place.gu || '읍·면·동' });
      }
    }
    for (const place of neighborhoodsFor(region.regionId)) {
      const href = neighborhoodPath(hub, place.name);
      if (!places.has(href) && isPublicPath(href)) {
        const gu = legal.find(item => item.slug === place.name)?.gu;
        const group = gu || (place.name.endsWith('구') ? place.name : place.group.endsWith(' 세부 지역') ? '읍·면·동' : place.group);
        places.set(href, { name: place.name, href, group });
      }
    }
    for (const group of city?.gus ?? []) {
      for (const name of group.d) {
        const href = placeLink(city!, group.g, name).href;
        if (!places.has(href)) places.set(href, { name, href, group: group.g === '전체' ? '읍·면·동' : group.g });
      }
    }
    for (const group of city?.gus ?? []) {
      const href = guLink(city!, group.g).href;
      if (group.g.endsWith('구') && isPublicPath(href) && !places.has(href)) places.set(href, { name: group.g, href, group: group.g });
    }
    const groups = [...new Set([...places.values()].map(place => place.group))].map(name => ({
      name, places: [...places.values()].filter(place => place.group === name),
    }));
    return {
      name: city?.c || region.name, province: '경기', tag: city?.tag || '출장',
      anchor: cityAnchor(city?.c || region.name), href: hub, groups,
    };
  });
}

export function areaEntries(): AreaEntry[] {
  const seoul = baseRegions.filter(region => region.province === 'seoul');
  const districts = seoul.map(region => ({ name: region.name, href: regionLink('seoul', region.regionId).href }));
  const specialties = publicRegionPages().filter(page => page.province === 'seoul' && page.service !== 'repair')
    .map(page => ({ name: page.h1, href: page.path }));
  return [
    ...gyeonggiEntries(),
    { name: '서울특별시', province: '서울', tag: '출장', anchor: cityAnchor('서울특별시'), href: '/areas/seoul/',
      groups: [{ name: '서울 자치구', places: districts }, ...(specialties.length ? [{ name: '지역별 전문 수리', places: specialties }] : [])] },
    ...CITIES.filter(city => city.p === '인천' || city.p === '충청').map(city => ({
      name: city.c, province: city.p, tag: city.tag, anchor: cityAnchor(city.c),
      href: cityLink(city).href,
      groups: city.gus.map(group => ({ name: group.g === '전체' ? '주요 출장 지역' : group.g, href: group.g === '전체' ? undefined : guLink(city, group.g).href, places: group.d.map(name => ({ name, href: placeLink(city, group.g, name).href })) })),
    })),
  ];
}
