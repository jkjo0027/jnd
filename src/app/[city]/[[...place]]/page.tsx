import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Breadcrumb from '@/components/Breadcrumb';
import PublicShell from '@/components/PublicShell';
import RegionPageView, { pinnedPhone } from '@/components/RegionPage';
import { composeRegionPage } from '@/content/gen/compose';
import { gyeonggiCityBySlug, gyeonggiCityPath } from '@/content/gyeonggi-paths';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { neighborhoodCases, neighborhoodPath, neighborhoodsFor } from '@/content/local-neighborhoods';
import { publicCases } from '@/lib/gate';
import { isPublicPath } from '@/lib/registry';
import { pageMeta } from '@/lib/seo';
import { INFO } from '@/lib/site';

type Route = { city: string; place?: string[] };

function resolveRoute({ city, place = [] }: Route) {
  const region = gyeonggiCityBySlug.get(decodeURIComponent(city));
  if (!region || place.length > 1) return null;
  const cityPath = gyeonggiCityPath(region.regionId)!;
  const local = place.length ? neighborhoodsFor(region.regionId).find(r => r.name === decodeURIComponent(place[0])) : undefined;
  if (place.length && !local) return null;
  const path = local ? neighborhoodPath(cityPath, local.name) : cityPath;
  return isPublicPath(path) ? { region, cityPath, local, path } : null;
}

export async function generateMetadata({ params }: { params: Promise<Route> }): Promise<Metadata> {
  const result = resolveRoute(await params);
  if (!result) return {};
  const { region, local, path } = result;
  if (local) {
    return pageMeta({
      title: `${region.label} ${local.name} 자동문 수리·설치 | ${local.site} | 제이앤디시스템`,
      description: `${region.name} ${local.name} 출장 상담. ${local.repair}`,
      path,
    });
  }
  const page = composeRegionPage(region.regionId, 'repair');
  return page ? pageMeta({ title: page.title, description: page.description, path }) : {};
}

export default async function KoreanRegionRoute({ params }: { params: Promise<Route> }) {
  const result = resolveRoute(await params);
  if (!result) notFound();
  const { region, cityPath, local, path } = result;
  if (!local) {
    const page = composeRegionPage(region.regionId, 'repair');
    if (!page) notFound();
    return <RegionPageView g={page} />;
  }
  const pinned = pinnedPhone(region.regionId);
  const guides = local.guides.map(handbookArticle).filter(article => article && isPublicPath(handbookPath(article.slug).split('#')[0]));
  const cases = [...neighborhoodCases(local.cases), ...publicCases().filter(c => local.cases.includes(c.id))
    .map(c => ({ href: `/cases/${c.id}/`, title: `${c.place} ${c.title}`, work: c.act }))];
  const cityName = region.label;
  return <PublicShell pinned={pinned}>
    <main className="page-narrow svcd">
      <Breadcrumb items={[
        { name: '홈', path: '/' }, { name: '경기도 출장 지역', path: '/areas/gyeonggi/' },
        { name: cityName, path: cityPath }, { name: local.name, path },
      ]} />
      <h1>{cityName} {local.name} 자동문 수리·설치</h1>
      <p className="lede">{local.site}에 맞춘 출장 상담과 설치 실측 안내입니다. 방문 일정을 잡을 때는 도로명 주소와 출입구 위치를 알려 주세요.</p>
      <dl className="meta"><dt>출장 지역</dt><dd>{region.name} {region.regionId === 'r48' ? local.group + ' ' : ''}{local.name}</dd>
        <dt>상담 시간</dt><dd>{INFO.hours}</dd><dt>출장비</dt><dd>{INFO.fee}</dd></dl>
      <h2>수리 접수 전 확인</h2>
      <p className="a">{local.repair}</p>
      <h2>자동문 설치·교체 실측 준비</h2>
      <p className="a">{local.install}</p>
      {cases.length > 0 && <section><h2>{local.name} 공개 작업 사례</h2>
        <div className="case-list-sm">{cases.map(c => <Link key={c.href} className="case-sm" href={c.href}>
          <span className="tx"><strong>{c.title}</strong><span style={{ display: 'block', marginTop: 6 }}>{c.work}</span></span>
        </Link>)}</div>
      </section>}
      {guides.length > 0 && <section><h2>출입구 상태에 맞는 추가 점검</h2>
        <div className="case-list-sm">{guides.map(article => article && <Link key={article.slug} className="case-sm" href={handbookPath(article.slug)}>
          <span className="tx"><strong>{article.title}</strong><span style={{ display: 'block', marginTop: 6 }}>{article.answer}</span></span>
        </Link>)}</div>
      </section>}
      <p><Link href={`${cityPath}#neighborhoods`}>{cityName} 전체 읍·면·동 안내</Link></p>
      <div className="cta-box"><p className="q">{local.name} 출장 상담</p>
        <a className="btn btn-primary" href={`tel:${pinned}`}>전화 상담 {pinned}</a>
        <Link className="btn btn-g100" href="/contact/#photo">사진으로 상담</Link>
      </div>
    </main>
  </PublicShell>;
}

export const dynamic = 'force-dynamic';
