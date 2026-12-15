import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import Breadcrumb from '@/components/Breadcrumb';
import LocalQuestions, { localFaqEntity } from '@/components/LocalQuestions';
import PublicShell from '@/components/PublicShell';
import GyeonggiServiceDecision, { neighborhoodServiceDecision } from '@/components/GyeonggiServiceDecision';
import RegionPageView, { pinnedPhone } from '@/components/RegionPage';
import { composeRegionPage } from '@/content/gen/compose';
import { gyeonggiFieldwork, gyeonggiSearchTopic } from '@/content/gyeonggi-fieldwork';
import { gyeonggiCityBySlug, gyeonggiCityPath } from '@/content/gyeonggi-paths';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { neighborhoodCases, neighborhoodConsultation, neighborhoodPath, neighborhoodsFor, sameGroupNeighborhoods } from '@/content/local-neighborhoods';
import { publicCases } from '@/lib/gate';
import { isPublicPath } from '@/lib/registry';
import { pageMeta } from '@/lib/seo';
import { abs, INFO } from '@/lib/site';
import { ORGANIZATION_ID } from '@/seo/entity-jsonld';

import { districtLead, districtsFor } from '@/content/district-service';
import DistrictService, { DistrictFacts } from '@/components/DistrictService';

import LegalPlaceService, { LegalDistrictLinks } from '@/components/LegalPlaceService';
import { legalLead, legalPlaces } from '@/content/legal-places';
import { legalIntake } from '@/content/legal-intake';
import PriorityAreas from '@/components/PriorityAreas';
import PriorityRegionalCases from '@/components/PriorityRegionalCases';
import { isPriorityRegionPath, priorityRelatedPlaces } from '@/lib/priority-regions';
import RegionalServiceEvidence from '@/components/RegionalServiceEvidence';

type Route = { city: string; place?: string[] };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...gyeonggiCityBySlug.entries()].flatMap(([city, region]) => [
    { city, place: [] },
    ...legalPlaces(city).map(p => ({ city, place: [p.slug] })),
    ...Array.from(new Set([...neighborhoodsFor(region.regionId), ...districtsFor(region.regionId)].map(p => p.name)), name => ({ city, place: [name] })),
  ].filter(route => resolveRoute(route)));
}
function resolveRoute({ city, place = [] }: Route) {
  const region = gyeonggiCityBySlug.get(decodeURIComponent(city));
  if (!region || place.length > 1) return null;
  const cityPath = gyeonggiCityPath(region.regionId)!;
  const local = place.length ? neighborhoodsFor(region.regionId).find(r => r.name === decodeURIComponent(place[0])) : undefined;
  const district = place.length ? districtsFor(region.regionId).find(d => d.name === decodeURIComponent(place[0])) : undefined;
  const legal = place.length ? legalPlaces(region.label).find(p => p.slug === decodeURIComponent(place[0])) : undefined;
  if (place.length && !local && !district && !legal) return null;
  const name = local?.name ?? district?.name ?? legal?.slug;
  const path = name ? neighborhoodPath(cityPath, name) : cityPath;
  return isPublicPath(path) ? { region, cityPath, local, district, legal, path } : null;
}

export async function generateMetadata({ params }: { params: Promise<Route> }): Promise<Metadata> {
  const result = resolveRoute(await params);
  if (!result) return {};
  const { region, local, district, legal, path } = result;
  if (legal) return pageMeta({
    title: [region.label, legal.gu, legal.name, '자동문 수리·설치'].filter(Boolean).join(' '),
    description: legalLead(region.name, legal),
    descriptionContext: [
      `${legal.admins.join('·')} 관할과 ${legal.roads.slice(0, 2).map(road => road.name).join('·') || legal.name} 주소별 출입구 접수 안내입니다.`,
      legalIntake(legal, region.label)?.rows[0].value,
      `${legal.name} 건물의 공용 출입구와 점포 전용문을 구분해 접수하세요.`,
    ],
    path,
  });
  if (district && !local) return pageMeta({
    title: `${region.label} ${district.name} 자동문 수리·설치 | ${district.roads[0]?.name ?? region.name} 출입구 상담`,
    description: districtLead(district, region.name),
    descriptionContext: [`주요 도로는 ${district.roads.slice(0,2).map(r => r.name).join('·')}입니다.`, '도로별 법정동과 건물 본번을 안내합니다.'], path,
  });
  const matchingPhoto = publicCases().find(c => c.regionId === region.regionId && (!local || local.cases.includes(c.id)));
  const image = matchingPhoto ? { src: matchingPhoto.img, alt: `${matchingPhoto.place} ${matchingPhoto.title}` } : undefined;
  if (local) {
    const area = region.regionId === 'r48' ? `${local.group} ${local.name}` : local.name;
    return pageMeta({
      title: `${region.label} ${local.name} 자동문 수리·설치 · ${local.topic} | 제이앤디시스템`,
      description: `${region.label} ${area} 자동문 수리·설치 안내. ${local.answer}`,
      descriptionContext: [local.install, ...local.guides.flatMap(slug => {
        const article = handbookArticle(slug);
        return article ? [article.decision] : [];
      })],
      path, image,
    });
  }
  const page = composeRegionPage(region.regionId, 'repair');
  if (!page) return {};
  const topic = gyeonggiSearchTopic[region.regionId];
  const field = gyeonggiFieldwork[region.regionId]?.check;
  return pageMeta({
    title: topic ? `${region.label} 자동문 수리·설치 · ${topic} | 제이앤디시스템` : page.title,
    description: gyeonggiFieldwork[region.regionId]?.summary ?? page.description,
    descriptionContext: [page.lead, ...(field ? [field.repair, field.install] : []), page.region.access],
    path, image,
  });
}

export default async function KoreanRegionRoute({ params }: { params: Promise<Route> }) {
  const result = resolveRoute(await params);
  if (!result) notFound();
  const { region, cityPath, local, district, legal, path } = result;
  if (isPriorityRegionPath(path)) await connection();
  const recent = isPriorityRegionPath(path) ? <PriorityRegionalCases path={path} /> : null;
  if (legal) return <LegalPlaceService recent={recent} city={region.name} base={cityPath} place={legal} phone={pinnedPhone(region.regionId)} />;
  if (district && !local) return <DistrictService recent={recent} rid={region.regionId} d={district} cityPath={cityPath} phone={pinnedPhone(region.regionId)} />;
  if (!local) {
    const page = composeRegionPage(region.regionId, 'repair');
    if (!page) notFound();
    return <RegionPageView g={page} recent={recent} priority={<PriorityAreas hub={path} />} />;
  }
  const pinned = pinnedPhone(region.regionId);
  const guides = local.guides.map(handbookArticle).filter(article => article && isPublicPath(handbookPath(article.slug).split('#')[0]));
  const cases = [...neighborhoodCases(local.cases), ...publicCases().filter(c => local.cases.includes(c.id))
    .map(c => ({ href: `/cases/${c.id}/`, title: `${c.place} ${c.title}`, work: c.act, result: c.res }))];
  const cityName = region.label;
  const serviceArea = ['경기도', region.name, ...(region.regionId === 'r48' ? [local.group] : []), local.name].join(' ');
  const title = `${cityName} ${local.name} 자동문 수리·설치`;
  const lead = local.answer;
  const questions = isPriorityRegionPath(path) ? [
    { question: `${local.name}의 ${local.site} 수리는 무엇부터 확인하나요?`, answer: local.repair || local.answer },
    { question: `${local.name}에서 자동문 설치·교체를 상담할 때 무엇을 준비하나요?`, answer: local.install },
    { question: `${local.name} 방문 시간은 어떻게 확인하나요?`, answer: `${serviceArea}의 도로명과 건물번호, 출입구 유형을 알려 주세요. 현장 위치와 작업 범위를 확인한 뒤 방문 가능 시간을 안내합니다.` },
  ] : [];
  const consultation = neighborhoodConsultation(region.regionId, local.name);
  const serviceDecision = neighborhoodServiceDecision(region.regionId, local.name);
  const nearby = priorityRelatedPlaces(path).filter(item => !sameGroupNeighborhoods(region.regionId, local.name).some(near => near.name === item.label));
  const sameGroup = sameGroupNeighborhoods(region.regionId, local.name)
    .map(item => ({ ...item, href: neighborhoodPath(cityPath, item.name) }))
    .filter(item => isPublicPath(item.href));
  return <PublicShell pinned={pinned}>
    <main className="page-narrow svcd">
      <Breadcrumb items={[
        { name: '홈', path: '/' }, { name: '경기도 출장 지역', path: '/areas/gyeonggi/' },
        { name: cityName, path: cityPath }, { name: local.name, path },
      ]} schema={{ name: title, description: lead, entities: [{
        '@type': 'Service', '@id': abs(path) + '#service', name: title, description: lead, url: abs(path),
        provider: { '@id': ORGANIZATION_ID }, areaServed: { '@type': ['동탄', '병점', '세교지구'].includes(local.name) ? 'Place' : 'AdministrativeArea', name: serviceArea },
      }, ...localFaqEntity(questions)] }} />
      <h1>{title}</h1>
      <p id="repair" className="lede">{lead}</p>
      <PriorityAreas hub={path} />
      {recent}
      <LocalQuestions questions={questions} />
      <RegionalServiceEvidence path={path} existingCases={local.cases} />
      <dl className="meta"><dt>출장 지역</dt><dd>{serviceArea}</dd>
        <dt>상담 시간</dt><dd>{INFO.hours}</dd><dt>출장비</dt><dd>{INFO.fee}</dd></dl>
      <nav className="related" aria-label="수리·설치 바로가기">
        <a href="#repair">고장 접수</a>{serviceDecision && <a href="#repair-scope">점검·교체 판단</a>}<a href="#install">설치·교체 실측</a>
        {cases.length > 0 && <a href="#local-cases">공개 작업 사례</a>}
      </nav>
      {cases.length > 0 && <section id="local-cases"><h2>{local.name} 공개 작업 사례</h2>
        <div className="case-list-sm">{cases.map(c => <Link key={c.href} className="case-sm" href={c.href}>
          <span className="tx">
            <strong>{c.title}</strong>
            <span style={{ display: 'block', marginTop: 6 }}>{c.work}</span>
            <span style={{ display: 'block', marginTop: 6 }}><strong>작업 뒤 확인</strong> · {c.result}</span>
          </span>
        </Link>)}</div>
      </section>}
      {serviceDecision && <section id="repair-scope">
        <h2>{serviceDecision.question}</h2>
        <p>{local.repair}</p>
        <GyeonggiServiceDecision decision={serviceDecision} />
      </section>}
      <h2 id="install">{local.site}에서 설치할 때 무엇을 확인하나요?</h2>
      <p className="a">{local.install}</p>
      {local.intakeQuestion && <section>
        <h2>{local.intakeQuestion.question}</h2>
        <p>{local.intakeQuestion.answer}</p>
      </section>}
      {guides.length > 0 && <section><h2>{local.site}에서 점검 내용을 어떻게 남기나요?</h2>
        {consultation && <article>
          <h3>{consultation[0]}</h3>
          <p>{consultation[1]}</p>
          <p>{consultation[2]}</p>
        </article>}
        {guides.map(article => article && <article key={article.slug}>
          <h3><Link href={handbookPath(article.slug)}>{article.title}</Link></h3>
          {!consultation && <>
            <p>{article.answer}</p>
            <ul>{article.checks.map(check => <li key={check}>{check}</li>)}</ul>
          </>}
        </article>)}
      </section>}
      {district && <DistrictFacts rid={region.regionId} d={district} />}
      <LegalDistrictLinks base={cityPath} district={local.name} />
      {nearby.length > 0 && <nav className="related" aria-label="같은 권역의 출장 지역">
        {nearby.map(item => <Link key={item.path} href={item.path}>{item.label} 자동문 수리</Link>)}
      </nav>}
      <p><Link href={`${cityPath}#neighborhoods`}>{cityName} {region.regionId === 'r48' || region.regionId === 'r53' ? '전체 읍·면·동' : '세부 지역별'} 자동문 출장 안내</Link></p>
      {sameGroup.length > 0 && <section>
        <h2>{local.group}의 다른 출장 지역</h2>
        <ul>{sameGroup.map(item => <li key={item.href}><Link href={item.href}>{item.name} 수리·설치 안내</Link> · {item.site}</li>)}</ul>
      </section>}
      <div className="cta-box"><p className="q">{local.name} 출장 상담</p>
        <a className="btn btn-primary" href={`tel:${pinned}`}>전화 상담 {pinned}</a>
        <Link className="btn btn-g100" href="/contact/#photo">사진으로 상담</Link>
      </div>
    </main>
  </PublicShell>;
}
