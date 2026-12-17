import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import AreaBrowser, { type AreaEntry } from '@/components/AreaBrowser';
import PriorityAreas from '@/components/PriorityAreas';
import Icon from '@/components/Icon';
import { pageMeta } from '@/lib/seo';
import { CITIES } from '@/content/site-data';
import { cityAnchor, regionLink, publicRegionPages } from '@/lib/links';
import { baseRegions, isPublicPath } from '@/lib/registry';
import { neighborhoodsFor, neighborhoodPath } from '@/content/local-neighborhoods';
import { districtsFor } from '@/content/district-service';
import { legalPlaces } from '@/content/legal-places';
import { priorityFeatured, priorityRegions } from '@/lib/priority-regions';

export const metadata: Metadata = pageMeta({
  title: '출장 지역 안내 | 서울·경기·충청 자동문 수리 출장 | 제이앤디시스템',
  description: '평택 본사에서 화성·수원·용인 등 경기도와 서울, 천안·아산·청주·세종·대전까지 자동문 수리·설치를 상담합니다. 경기도 긴급 방문 가능 여부는 접수 시 안내하며, 지역별 페이지에서 관할과 문의 준비 항목을 확인할 수 있습니다.',
  path: '/areas/',
});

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
    const groups = [...new Set([...places.values()].map(place => place.group))].map(name => ({
      name, places: [...places.values()].filter(place => place.group === name),
    }));
    return {
      name: city?.c || region.name, province: '경기', tag: city?.tag || '출장',
      anchor: cityAnchor(city?.c || region.name), href: hub, groups,
    };
  });
}

function areaEntries(): AreaEntry[] {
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
      groups: city.gus.map(group => ({ name: group.g === '전체' ? '주요 출장 지역' : group.g, places: group.d.map(name => ({ name })) })),
    })),
  ];
}

export default function Areas() {
  return <PublicShell>
    <main className="page-narrow">
      <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '출장 지역', path: '/areas/' }]} />
      <h1 style={{ margin: '0 0 16px', fontSize: 'var(--fs-1)', letterSpacing: '-0.03em', fontWeight: 800 }}>출장 지역</h1>
      <p style={{ margin: '0 0 32px', fontSize: 'var(--fs-3)', lineHeight: 1.6, color: 'var(--g600)' }}>평택 본사에서 서울·경기 수도권과 충청권까지 직접 출장해요. 경기도권은 당일·긴급 출장이 가능해요.</p>
      <PriorityAreas compact />
      <div className="hub-grid">
        <Link href="/areas/gyeonggi/" className="hub-cell">경기 자동문 수리·설치<Icon name="arrow-right" /></Link>
        <Link href="/areas/seoul/" className="hub-cell">서울 자동문 수리·설치<Icon name="arrow-right" /></Link>
      </div>
      <AreaBrowser areas={areaEntries()} />
    </main>
  </PublicShell>;
}
