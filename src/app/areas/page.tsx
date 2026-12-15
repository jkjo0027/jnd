import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import AreaBrowser from '@/components/AreaBrowser';
import PriorityAreas from '@/components/PriorityAreas';
import Icon from '@/components/Icon';
import { pageMeta } from '@/lib/seo';
import { CITIES } from '@/content/site-data';
import { cityLink, cityAnchor, guLink, publicRegionPages } from '@/lib/links';
import { isPublicPath, regionById } from '@/lib/registry';
import { neighborhoodsFor, neighborhoodPath } from '@/content/local-neighborhoods';

export const metadata: Metadata = pageMeta({
  title: '출장 지역 안내 | 서울·경기·충청 자동문 수리 출장 | 제이앤디시스템',
  description: '평택 본사에서 화성·수원·용인 등 경기도와 서울, 천안·아산·청주·세종·대전까지 자동문 수리·설치를 상담합니다. 경기도 긴급 방문 가능 여부는 접수 시 안내하며, 지역별 페이지에서 관할과 문의 준비 항목을 확인할 수 있습니다.',
  path: '/areas/',
});

export default function Areas() {
  const hrefs = Object.fromEntries(CITIES.map(c => {
    const city = cityLink(c).href;
    const places = c.regionId && c.p === '경기' ? neighborhoodsFor(c.regionId)
      .map(({ name, group }) => ({ name, group, href: neighborhoodPath(city, name) }))
      .filter(place => isPublicPath(place.href)) : [];
    return [c.c, { city, places, gus: Object.fromEntries(c.gus.map(g => [g.g, guLink(c, g.g).href])) }];
  }));
  const pub = publicRegionPages();
  return (
    <PublicShell>
      <main className="page-narrow">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '출장 지역', path: '/areas/' }]} />
        <h1 style={{ margin: '0 0 16px', fontSize: 'var(--fs-1)', letterSpacing: '-0.03em', fontWeight: 800 }}>출장 지역</h1>
        <p style={{ margin: '0 0 32px', fontSize: 'var(--fs-3)', lineHeight: 1.6, color: 'var(--g600)' }}>평택 본사에서 서울·경기 수도권과 충청권까지 직접 출장해요. 경기도권은 당일·긴급 출장이 가능해요.</p>
        <PriorityAreas compact />
        <div className="hub-grid">
          <Link href="/areas/gyeonggi/" className="hub-cell">경기 자동문 수리·설치<Icon name="arrow-right" /></Link>
          <Link href="/areas/seoul/" className="hub-cell">서울 자동문 수리·설치<Icon name="arrow-right" /></Link>
        </div>
        {pub.length > 0 && (
          <>
            <h2 style={{ margin: '0 0 12px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>지역별 상세 안내</h2>
            <div className="hub-grid">{pub.map((r) => <Link key={r.path} href={r.path} className="hub-cell">{r.h1}<Icon name="arrow-right" /></Link>)}</div>
          </>
        )}
        <AreaBrowser hrefs={hrefs} />
        <div className="local-area-notes">{CITIES.filter(c => !c.regionId).map(c => <section key={c.c} id={cityAnchor(c.c)}>
          <h2>{c.c} 자동문 출장 안내</h2><p>{c.c}의 {c.gus.flatMap(g => g.d).join(' · ')} 등 지역에서 자동문 설치·수리 상담을 접수합니다. 현장 위치와 증상에 따라 방문 가능 일정과 작업 범위를 상담해 주세요.</p>
          <Link href="/services/repair/">자동문 수리 안내</Link> · <Link href="/services/install/">자동문 설치 안내</Link> · <Link href="/contact/#inquiry">{c.c} 문의 남기기</Link>
        </section>)}</div>
        <p className="sr-only">{CITIES.filter((c) => c.regionId).map((c) => regionById(c.regionId!)?.label).join(', ')}</p>
      </main>
    </PublicShell>
  );
}
