import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import RegionalConsultation, { consultationQuestions } from './RegionalConsultation';
import { CaseCardRow } from './CaseCards';
import { caseDirectory, selectRegionalCases } from '@/lib/server/case-directory';
import { newestCaseFirst, registeredCase } from '@/lib/case-order';
import RegionPhotoCard from './RegionPhotoCard';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import GyeonggiDirectory from '@/components/GyeonggiDirectory';
import GyeonggiServiceDecision, { cityServiceDecision } from '@/components/GyeonggiServiceDecision';
import { CONSULT_PHONES, INFO } from '@/lib/site';
import { CITIES, type Case } from '@/content/site-data';
import { REGION_PAGES } from '@/content/regions';
import { SERVICE_IDS, SERVICE_BLOCKS, composeRegionPage, type GeneratedPage, type GenSection } from '@/content/gen/compose';
import { SERVICES } from '@/content/services';
import { pinIndex, isPublicPath, ops, isPreview, publicRecords, baseRegions } from '@/lib/registry';
import { regionPath, regionLink, placeLink } from '@/lib/links';
import { publicCases } from '@/lib/gate';
import { faqJsonLd, ORGANIZATION_ID, type SchemaNode } from '@/seo/entity-jsonld';
import { abs } from '@/lib/site';
import { handbookArticle, handbookPath } from '@/content/handbook';
import consultationData from '@/content/region-consultation.json';
import cityConsultation from '@/content/gyeonggi-consultation.json';
import { areaCasePath, areaRecords } from '@/content/area-records';
import { gyeonggiCasesFor, gyeonggiFieldwork } from '@/content/gyeonggi-fieldwork';
import { nearbyGyeonggiCities } from '@/content/gyeonggi-paths';
import { LegalDirectory } from './LegalPlaceService';
import { legalPlaces } from '@/content/legal-places';
import { districtsFor } from '@/content/district-service';
import { DistrictDirectory } from './DistrictService';
import { neighborhoodPath, neighborhoodsFor } from '@/content/local-neighborhoods';
import { borderingSeoulDistricts, seoulRepairIntake, seoulSpecialty } from '@/content/seoul-intake';

const repairComparisonByTopic: Record<string, string> = {
  access: 'c4',
  'sensor-care': 'c2',
  switches: 'c1',
  mechanical: 'c3',
  quotation: 'c3',
};

const comparisonFocus: Record<string, string> = {
  c1: '스위치를 눌러도 반응이 없는지, 문이 열리다가 멈추는지 구분해 알려 주세요.',
  c2: '문이 다시 열리는 위치와 출입구 위 센서의 위치가 보이게 찍어 주세요.',
  c3: '문이 부딪히는 지점과 소리가 나는 순간을 함께 알려 주세요.',
  c4: '번호 입력부터 문이 열릴 때까지 어느 단계에서 문제가 생기는지 알려 주세요.',
  c5: '문을 열었을 때 통과하는 폭과 양쪽 문짝이 움직이는 방향을 알려 주세요.',
  c6: '기존 유리문과 바닥, 스위치를 달 수 있는 벽이 한 사진에 보이게 찍어 주세요.',
  c7: '출입구 끝에서 끝까지의 폭과 바닥 단차를 함께 확인해 주세요.',
  c8: '기존 문틀과 철거할 범위가 보이도록 출입구 전체를 찍어 주세요.',
};

const featuredCityWork: Record<string, string[]> = {
  r40: ['ansan-e3-floor-drag'],
  r48: ['c1'],
  r53: ['pyeongtaek-jisan-multiple-wear'],
  r56: ['dongtan-dual-touch-circuit', 'c4'],
};

/** 지역 상세: 고정 지역 키(rNN) 해시로 상담번호 1개 배정 → 헤더·모바일바·본문 CTA 모두 같은 번호 */
export function pinnedPhone(rid: string) {
  const phones = isPreview || ops.phonesVerified ? [...CONSULT_PHONES] : [CONSULT_PHONES[0]];
  return phones[pinIndex(rid, phones.length)];
}

async function PublicRegionConsultation({ g }: { g: GeneratedPage }) {
  const name = g.region.name;
  const province = g.province === 'seoul' ? '서울' : '경기도';
  const hub = regionLink(g.province, g.rid).href;
  const hand = REGION_PAGES.find(page => page.pageId === g.pageId);
  const editorial = g.province === 'gyeonggi' && g.service === 'repair'
    ? cityConsultation[g.rid as keyof typeof cityConsultation] : undefined;
  const existingQuestions = editorial?.faq ?? hand?.faq ?? g.sections.find(section => section.faq?.length)?.faq ?? [];
  const first = existingQuestions[0];
  const questions = consultationQuestions(name, first ? { question: first.q, answer: first.a } : undefined,
    `${name} ${g.region.zones.slice(0, 3).join('·')} 등에서 출장 상담을 받습니다. 방문 가능 시간은 현장 주소와 작업 내용을 확인한 뒤 안내해 드려요.`);
  if (existingQuestions[1]) questions[2] = { question: existingQuestions[1].q, answer: existingQuestions[1].a };
  const lead = `${province} ${name} ${g.label} 출장 상담을 안내합니다. 현장 주소와 자동문 증상을 알려주시면 작업 범위와 방문 가능 일정을 확인해 드려요.`;
  const neighbors = baseRegions.filter(region => region.province === g.province && region.regionId !== g.rid)
    .slice(0, 6).map(region => ({ name: region.name, href: regionLink(region.province, region.regionId).href }));
  const places = new Map<string, { name: string; href: string; group: string }>();
  if (g.province === 'gyeonggi') {
    const slug = hub.split('/')[1];
    const legal = legalPlaces(slug);
    const districts = districtsFor(g.rid);
    const neighborhoods = neighborhoodsFor(g.rid);
    for (const record of publicRecords().filter(record => record.path.startsWith(hub) && record.path.split('/').length === 4)) {
      const local = record.path.split('/')[2];
      const place = legal.find(item => item.slug === local);
      const district = districts.find(item => item.name === local);
      const neighborhood = neighborhoods.find(item => item.name === local);
      const group = place?.gu || district?.gu || neighborhood?.group || '읍·면·동';
      places.set(record.path, { name: place?.name || local, href: record.path, group });
    }
    const listedCity = CITIES.find(city => city.regionId === g.rid);
    if (listedCity) for (const group of listedCity.gus) for (const place of group.d) {
      const href = placeLink(listedCity, group.g, place).href;
      if (!places.has(href)) places.set(href, { name: place, href, group: group.g === '전체' ? '읍·면·동' : group.g });
    }
  } else {
    const seoul = CITIES.find(city => city.p === '서울')!;
    for (const place of seoul.gus.find(group => group.g === name)?.d ?? []) {
      const href = placeLink(seoul, name, place).href;
      places.set(href, { name: place, href, group: name + ' 주요 지역' });
    }
  }
  const directory = [...new Set([...places.values()].map(place => place.group))].map(group => ({
    name: group, links: [...places.values()].filter(place => place.group === group),
  }));
  return <RegionalConsultation path={g.path} name={name} title={g.h1} lead={lead} serviceArea={`${province} ${name}`}
    phone={pinnedPhone(g.rid)} crumbs={[{name:'홈',path:'/'},{name:'출장 지역',path:'/areas/'},{name:province,path:`/areas/${g.province}/`},{name,path:g.path}]}
    questions={questions} casePath={hub} service={g.service} referencePath={g.province === 'seoul' ? '/areas/seoul/' : undefined}
    referenceName={province} related={neighbors} directory={directory}
    parent={{name:`${province} 전체 출장 지역`,href:`/areas/${g.province}/`}} />;
}

export default async function RegionPageView({ g, draft = false, priority }: { g: GeneratedPage; draft?: boolean; priority?: React.ReactNode }) {
  if (!draft) return <PublicRegionConsultation g={g} />;
  const hand = REGION_PAGES.find((r) => r.pageId === g.pageId);
  const city = CITIES.find((c) => c.regionId === g.rid);
  const pinned = pinnedPhone(g.rid);
  const pool = publicCases();
  const exact: Case[] = pool.filter((c) => c.regionId === g.rid && (g.service === 'install' ? c.kind === 'install' : g.service === 'repair' ? true : c.svc === g.service));
  const svc = SERVICES.find((s) => s.id === g.service);
  const provName = g.province === 'seoul' ? '서울' : '경기';
  const siblings = SERVICE_IDS.filter((s) => s !== g.service).map((s) => ({ s, p: regionPath(g.province, g.rid, s) })).filter((x) => x.p.split('#')[0] !== g.path && isPublicPath(x.p.split('#')[0]));
  const dongs = [...new Set([...g.region.dongs, ...(city?.gus.flatMap(x => x.d) || [])])];
  const kind = g.service === 'install' ? 'install' : 'repair';
  const consultation = g.service === 'repair' || g.service === 'install'
    ? consultationData[g.rid as keyof typeof consultationData]?.[kind]
    : undefined;
  const guideSlugs = consultation?.guides ?? (g.service === 'sensor'
    ? ['sensor-identification', 'sensor-after-service'] : g.service === 'motor'
      ? ['motor-quote', 'repeat-impact'] : []);
  const articles = guideSlugs.map(handbookArticle).filter(a => !!a);
  const installation = g.service === 'repair' ? composeRegionPage(g.rid, 'install') : null;
  const installNote = installation ? consultationData[g.rid as keyof typeof consultationData]?.install : undefined;
  const installHand = installation && REGION_PAGES.find(r => r.path === installation.path);
  const installArticles = (installNote?.guides ?? []).map(handbookArticle).filter(a => !!a);
  const editorial: (typeof cityConsultation.r26 & { estimateNote?: string }) | undefined = g.province === 'gyeonggi' && g.service === 'repair'
    ? cityConsultation[g.rid as keyof typeof cityConsultation]
    : undefined;
  const questions = editorial?.faq ?? [...(hand?.faq || []), ...(installHand?.faq || [])]
    .filter((f, i, all) => all.findIndex(x => x.q === f.q) === i);
  const useDistrictChecklist = g.province === 'seoul' && g.service === 'repair' && !!consultation;
  const districtIntake = useDistrictChecklist ? seoulRepairIntake[g.rid] : undefined;
  const specialty = g.province === 'seoul' ? seoulSpecialty[`${g.rid}:${g.service}`] : undefined;
  const preparation = useDistrictChecklist ? [] : [...new Set(articles.flatMap(a => a.handoff))];
  const referenceIds = articles.flatMap(a => a.fieldCase ? [a.fieldCase.id] : []);
  const showPhotoEvidence = g.service === 'repair' || g.service === 'install';
  if (showPhotoEvidence) {
    referenceIds.push(...articles.flatMap(a => repairComparisonByTopic[a.category] ?? []));
    referenceIds.push(...installArticles.flatMap(a => a.fieldCase ? [a.fieldCase.id] : []), 'c1', 'c2', 'c3');
  }
  const comparison = referenceIds.map(id => pool.find(c => c.id === id && c.regionId !== g.rid)).find(Boolean);
  const referenceCases = (comparison ? [...exact, comparison] : exact)
    .sort((a, b) => newestCaseFirst(registeredCase(`/cases/${a.id}/`), registeredCase(`/cases/${b.id}/`)));
  const fieldwork = g.province === 'gyeonggi' && g.service === 'repair' ? gyeonggiFieldwork[g.rid] : undefined;
  const serviceDecision = fieldwork ? cityServiceDecision(g.rid) : undefined;
  const nearbyCities = fieldwork ? nearbyGyeonggiCities(g.rid).filter(neighbor => isPublicPath(neighbor.path)) : [];
  const nearbyDistrict = g.province === 'seoul' && g.service === 'repair'
    ? borderingSeoulDistricts.find(pair => pair.some(id => id === g.rid))?.find(id => id !== g.rid)
    : undefined;
  const nearbyDistrictPage = nearbyDistrict ? composeRegionPage(nearbyDistrict, 'repair') : null;
  const cityCases = fieldwork ? gyeonggiCasesFor(g.rid) : [];
  const regionalCases = draft ? [] : selectRegionalCases(await caseDirectory(), { rid: g.rid, service: g.service });
  const featuredWork = (fieldwork ? featuredCityWork[g.rid] ?? [] : []).map(id => {
    const photoCase = exact.find(c => c.id === id);
    if (photoCase) return {
      href: `/cases/${photoCase.id}/`, kind: photoCase.kind, image: photoCase.id === 'c1' ? photoCase.img : undefined,
      title: `${photoCase.id === 'c1' ? '용인 양지읍 빌라' : photoCase.place} ${photoCase.title}`,
      finding: photoCase.check, work: photoCase.act, result: photoCase.res,
    };
    const branchCase = cityCases.find(c => c.slug === id);
    if (branchCase) return {
      href: branchCase.href, kind: branchCase.kind, image: undefined,
      title: branchCase.title, finding: branchCase.summary, work: branchCase.work, result: branchCase.result,
    };
  }).filter(c => c !== undefined).sort((a, b) =>
    newestCaseFirst(registeredCase(a.href, cityCases.find(c => c.href === a.href)?.posted),
      registeredCase(b.href, cityCases.find(c => c.href === b.href)?.posted)));
  const neighborhoods = fieldwork ? neighborhoodsFor(g.rid).filter(r => isPublicPath(neighborhoodPath(g.path, r.name))) : [];
  const localHeading = g.rid === 'r48' || g.rid === 'r53' ? '읍·면·동별 출장' : '세부 지역별 출장';
  const neighborhoodGroups = [...new Set(neighborhoods.map(r => r.group))];
  const localEvidence = exact.length > 0;
  const records = g.service === 'repair' || g.service === 'install'
    ? [...areaRecords(g.rid)].sort((a, b) =>
        newestCaseFirst(registeredCase(areaCasePath(a.slug)), registeredCase(areaCasePath(b.slug))))
    : [];
  const localWork = [...records.map(r => `${r.site} ${r.facts.find(f => f[0] === '문 방식')?.[1] ?? ''} 자동문 설치`.replace('  ', ' ')), ...(records.length ? exact.map(c => `${c.place} ${c.title}`) : [])];
  const lead = fieldwork?.summary ?? (localWork.length ? `${g.region.name}에서 진행한 작업 기록이 있어요: ${localWork.join(', ')}. 비슷한 증상이나 출입구 조건이라면 이 기록과 비교해 상담할 수 있어요.` : g.lead);
  const localSections: GenSection[] = [
    ...(fieldwork ? [{ id: 'field-checks', n: '03-1', h2: editorial?.question ?? `${g.region.short} 현장 유형별 접수와 실측` }] : []),
    ...(serviceDecision ? [{ id: 'repair-scope', n: '', h2: serviceDecision.question }] : []),
    ...(neighborhoods.length ? [{ id: 'neighborhoods', n: '03-2', h2: `${g.region.short} ${localHeading} 안내` }] : []),
  ];
  const highlight: GenSection[] = featuredWork.length ? [{ id: 'featured-work', n: '', h2: `${g.region.short} 자동문 현장 사례` }] : [];
  const sections = [...highlight, ...g.sections.slice(0, 3), ...localSections, ...(installation ? [{ id: 'install', n: fieldwork ? '03-3' : '03-1', h2: `${g.region.short} 자동문 설치 준비` }] : []), ...g.sections.slice(3)].flatMap(s => s.id === 's-case' ? [
      ...(regionalCases.length ? [{ id: 'local-cases', n: '09', h2: `${g.region.name}에서 진행한 실제 작업` }] : []),
      ...(records.length ? [{ id: 's-record', n: '09', h2: `${g.region.name} 작업 기록` }] : []),
      { ...s, n: regionalCases.length || records.length ? '09-1' : s.n },
    ] : [s]).filter(s => (s.id !== 's-faq' || questions.length) && (s.id !== 's-case' || referenceCases.length))
    .map(s => s.id === 's-case' ? { ...s, h2: localEvidence ? '이 지역 작업 사진과 비교 사례' : '작업 범위를 비교할 다른 지역 사례' } : s);
  const caseAnchor = regionalCases.length ? 'local-cases' : featuredWork.length ? 'featured-work' : records.length ? 's-record' : 's-case';
  const serviceLd: SchemaNode = { '@type': 'Service', name: g.h1, serviceType: g.label, areaServed: { '@type': 'AdministrativeArea', name: `${provName} ${g.region.name}` }, provider: { '@id': ORGANIZATION_ID }, url: abs(g.path), availableChannel: { '@type': 'ServiceChannel', serviceUrl: abs('/contact/'), servicePhone: { '@type': 'ContactPoint', telephone: '+82-' + pinned, availableLanguage: ['ko'] } } };
  return (
    <PublicShell pinned={pinned}>
      {draft && <div className="draft-banner"><span>검수 대기 초안 · 공개 전</span><span>{g.pageId}</span><span>상담번호 고정 배정: {pinned}</span></div>}
      <main>
        <section className="rd-hero">
          <div className="wrap">
            <Breadcrumb dark items={[{ name: '홈', path: '/' }, { name: '출장 지역', path: '/areas/' }, { name: provName, path: `/areas/${g.province}/` }, { name: g.h1, path: g.path }]}
              schema={draft ? false : { description: lead, entities: [serviceLd, ...faqJsonLd(questions)] }} />
            <div className="grid">
              <div>
                <p className="k"><i className="ln" /><span>{g.region.name}</span><span className="sl">/</span><span>{city?.tag && city.tag !== '출장' ? `${city.tag} · ` : ''}출장 지역</span></p>
                <h1>{g.h1}</h1>
                <p className="lede">{lead}</p>
                {fieldwork && records.filter(r => isPublicPath(areaCasePath(r.slug))).map(r => (
                  <p key={r.slug}><Link href={areaCasePath(r.slug)}>{r.title} 사례 보기</Link></p>
                ))}
                <div className="acts">
                  <a href={'tel:' + pinned} className="btn btn-primary"><Icon name="phone" />전화 상담 {pinned}</a>
                  <Link href="/contact/#inquiry" className="btn ghost">문의 남기기</Link>
                </div>
                {fieldwork && <nav className="acts" aria-label="수리·설치 바로가기">
                  <a className="btn ghost" href="#field-checks">수리 접수</a>
                  <a className="btn ghost" href="#install">설치 견적 준비</a>
                  {(regionalCases.length > 0 || featuredWork.length > 0 || records.length > 0 || localEvidence) && <a className="btn ghost" href={`#${caseAnchor}`}>이 지역 작업 사례</a>}
                  {neighborhoods.length > 0 && <a className="btn ghost" href="#neighborhoods">{localHeading}</a>}
                </nav>}
              </div>
              <dl>
                <div><dt>출장 범위</dt><dd>{g.region.name} 전체{g.aliases.length ? ` · ${g.aliases.slice(0, 4).join('·')}${g.aliases.length > 4 ? ' 등' : ''}` : ''}</dd></div>
                <div><dt>상담 시간</dt><dd>{INFO.hours}</dd></div>
                <div><dt>출장비</dt><dd>{INFO.fee}</dd></div>
                <div><dt>본사</dt><dd>경기 평택</dd></div>
              </dl>
            </div>
          </div>
        </section>
        <div className="rd-body">
          <aside className="rd-toc">
            <p className="k">이 페이지에서</p>
            <nav aria-label="목차"><ol>{sections.map((s) => <li key={s.id}><a href={'#' + s.id}>{s.h2.replace(`${g.region.short} `, '').replace(`${g.region.name} `, '')}</a></li>)}</ol></nav>
          </aside>
          <div style={{ minWidth: 0 }}>
            {sections.map((s) => (
              <section key={s.id} id={s.id} className={`rd-sec${s.id === 's-faq' ? ' rd-faq' : ''}`}>
                <div className="h">{s.n && <span className="n">{s.n}</span>}<h2>{s.h2}</h2></div>
                {s.id === 'featured-work' && <div className="case-list-sm">
                  {featuredWork.map(c => <Link key={c.href} href={c.href} className="case-sm">
                    {c.image && <span className="th"><img src={c.image} alt={c.title} loading="lazy" width={800} height={600} className="img-cover" /></span>}
                    <span className="tx">
                      <span className="k" style={{ display: 'block' }}>{c.kind === 'install' ? '설치 사례' : '수리 사례'}</span>
                      <strong>{c.title}</strong>
                      <span style={{ display: 'block', marginTop: 6 }}>{c.finding}</span>
                      <span style={{ display: 'block', marginTop: 6 }}><strong>작업</strong> · {c.work}</span>
                      <span style={{ display: 'block', marginTop: 6 }}><strong>확인 결과</strong> · {c.result}</span>
                    </span>
                    <Icon name="chevron-right" />
                  </Link>)}
                </div>}
                {s.id === 'field-checks' && fieldwork && <>
                  {editorial && <p className="b">{editorial.answer}</p>}
                  <div className="rd-table-wrap">
                    <table className="rd-checks">
                      <caption>{g.region.short} 권역별 수리·설치 상담 자료</caption>
                      <thead><tr><th scope="col">권역과 출입구</th><th scope="col">고장 접수</th><th scope="col">설치 실측</th></tr></thead>
                      <tbody>{[fieldwork.check, ...(fieldwork.additional ?? [])].map(check =>
                        <tr key={check.site}><th scope="row">{check.site}</th><td>{check.repair}</td><td>{check.install}</td></tr>
                      )}</tbody>
                    </table>
                  </div>
                  {editorial && <ul className="b">{editorial.references
                    .filter(ref => isPublicPath(ref.href.split('#')[0]))
                    .map(ref => <li key={ref.href}><Link href={ref.href}>{ref.label}</Link> <small>({ref.scope})</small></li>)}</ul>}
                  <Link href="/contact/#photo">출입구 사진으로 상담하기</Link>
                </>}
                {s.id === 'repair-scope' && serviceDecision && <GyeonggiServiceDecision decision={serviceDecision} />}
                {s.id === 'neighborhoods' && priority}
                {s.id === 'neighborhoods' && <DistrictDirectory rid={g.rid} path={g.path} />}
                {s.id === 'neighborhoods' && <LegalDirectory city={g.path.split('/')[1]} base={g.path} />}
                {s.id === 'neighborhoods' && neighborhoodGroups.map(group => <div key={group} id={group}>
                  <h3>{g.rid === 'r53' ? `${group} 생활권` : group}</h3>
                  <div className="region-photos">{neighborhoods.filter(r => r.group === group).map(r => <RegionPhotoCard key={r.name} path={neighborhoodPath(g.path, r.name)} title={r.name} detail={r.topic} />)}</div>
                </div>)}
                {s.id === 'local-cases' && <>
                  <div className="case-list-sm">{regionalCases.map(item => <CaseCardRow key={item.href} item={item} />)}</div>
                </>}
                {s.id === 'install' && installation && <>
                  <p className="b">{useDistrictChecklist ? installation.lead : installNote?.note ?? installation.lead}</p>
                  {installHand && <ul className="b">{[...installHand.siteNotes, ...installHand.prepare, ...installHand.quoteFactors].map((x, i) => <li key={i}>{x}</li>)}</ul>}
                  <div className="case-list-sm">{installArticles.map(a => <Link className="case-sm" key={a.slug} href={handbookPath(a.slug)}><span className="tx"><strong>{a.title}</strong></span><Icon name="chevron-right" /></Link>)}</div>
                  <Link href="/services/install/">철거·전원·출입통제까지 설치 견적 범위 보기</Link>
                </>}
                {s.id === 's-service' && consultation
                  ? useDistrictChecklist
                    ? <dl className="rd-district-checks">
                        <dt>수리 요청에 남길 현장 정보</dt>
                        <dd>{consultation.note}</dd>
                        {installNote && <><dt>문을 바꾸기 전 실측 사항</dt><dd>{installNote.note}</dd></>}
                      </dl>
                    : <p className="b">{consultation.note}</p>
                  : s.id === 's-scope' && specialty ? <p className="b">{specialty}</p>
                    : s.id !== 's-cost' ? s.paras?.map((p, i) => <p key={i} className="b">{p}</p>) : null}
                {s.id === 's-service' && districtIntake && <p className="b">{districtIntake}</p>}
                {s.id === 's-scope' && !specialty && (
                  <>
                    {hand && <p className="b">{hand.lead}</p>}
                    <div className="dong-chips">{dongs.map((x) => <span key={x}>{x}</span>)}</div>
                    {hand && hand.siteNotes.length > 0 && <ul className="b">{hand.siteNotes.map((e) => <li key={e}>{e}</li>)}</ul>}
                  </>
                )}
                {s.id === 's-service' && !exact.length && <p className="ref-note">{svc && <><Link href={svc.path}>{svc.h1} 작업 절차</Link> · </>}<Link href="/cases/">다른 지역의 시공 사진과 작업 결과</Link></p>}
                {s.items && <ul className="b">{s.items.map((it) => <li key={it}>{it}</li>)}</ul>}
                {s.id === 's-sym' && <div className="case-list-sm">{articles.map(a =>
                  <Link key={a.slug} href={handbookPath(a.slug)} className="case-sm"><span className="tx"><strong>{a.title}</strong></span><Icon name="chevron-right" /></Link>
                )}</div>}
                {s.id === 's-parts' && <div className="related"><Link href="/services/sensor/">감지센서와 안전센서 점검</Link><Link href="/services/motor/">모터·컨트롤러 교체 판단</Link><Link href="/services/switch/">스위치·수신기 점검</Link></div>}
                {s.id === 's-cost' && <Link href={g.service === 'install' ? '/services/install/' : '/services/repair/'}>{g.service === 'install' ? '실측과 설치 견적 범위' : '수리 비용과 작업 범위 확인'}</Link>}
                {!!hand?.prepare.length && s.id === 's-cost' && (<><h3 style={{ margin: '24px 0 8px', fontSize: 'var(--fs-b)', fontWeight: 800 }}>상담 때 알려주시면 빨라요</h3><ul className="b">{hand.prepare.map(item => <li key={item}>{item}</li>)}</ul></>)}
                {s.id === 's-cost' && !hand && preparation.length > 0 && <><h3 style={{ margin: '24px 0 8px', fontSize: 'var(--fs-b)', fontWeight: 800 }}>위 상황을 상담할 때 준비할 자료</h3><ul className="b">{preparation.map(item => <li key={item}>{item}</li>)}</ul><p className="ref-note">{editorial?.estimateNote ?? '외부에서 확인할 수 있는 자료만 준비해 주세요. 장치를 열어야 알 수 있는 정보는 미확인으로 남겨도 됩니다.'}</p></>}
                {s.id === 's-cost' && hand && hand.quoteFactors.length > 0 && <ul className="b">{hand.quoteFactors.map((e) => <li key={e}>{e}</li>)}</ul>}
                {s.id === 's-record' && <>
                  <p className="b">기존 홈페이지 시공갤러리에 올렸던 {g.region.name} 현장 기록입니다. 현장마다 조건이 달라, 같은 사양이 맞는지는 실측 후 안내합니다.</p>
                  {records.map(r => <article key={r.source}>
                    <h3 style={{ margin: '24px 0 8px', fontSize: 'var(--fs-b)', fontWeight: 800 }}>{r.site}</h3>
                    {isPublicPath(areaCasePath(r.slug)) ? <>
                      <p className="b">{r.summary}</p>
                      <Link href={areaCasePath(r.slug)}>{r.title} 작업 기록 보기</Link>
                    </> : <>
                      <p className="b">{r.request}</p>
                      <ul className="b">{r.facts.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
                      <p className="b">{r.work}</p>
                    </>}
                  </article>)}
                  <Link href="/services/install/">자동문 설치 작업 절차와 범위 보기</Link>
                </>}
                {s.id === 's-case' && (
                  <>

                    <div className="case-grid">
                      {referenceCases.map(c => {
                        const local = c.regionId === g.rid;
                        const work = c.kind === 'install' ? '설치' : '수리';
                        return (
                          <Link key={c.id} href={`/cases/${c.id}/`} className="case-card">
                            <span className="th"><img src={c.img} alt={`${c.place} ${c.title}`} loading="lazy" width={800} height={600} className="img-cover" /></span>
                            <div>
                              <p className="s">{local ? `${g.region.name} 실제 ${work} 기록` : `다른 지역의 ${work} 참고 사진`}</p>
                              <p className="k">{c.place}</p>
                              <h3>{c.title}</h3>
                              {local && <p className="s">{c.kind === 'install' ? '설치 요청' : '증상'} · {c.sym}</p>}
                              {local && <p className="s">작업 · {c.act}</p>}
                              {local && <p className="s">결과 · {c.res}</p>}
                              {!local && comparisonFocus[c.id] && <p className="s" style={{ marginTop: 8 }}>{comparisonFocus[c.id]}</p>}
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                  </>
                )}
                {s.id === 's-faq' && questions.map(f => <article key={f.q}><h3>{f.q}</h3><p>{f.a}</p></article>)}
                {s.id === 's-near' && (
                  <>
                    <div className="near-grid">
                      {siblings.map((x) => <Link key={x.p} href={x.p} className="near">{g.region.short} {SERVICE_BLOCKS[x.s].label}<Icon name="arrow-up-right" /></Link>)}
                      <Link href={`/areas/${g.province}/`} className="near">{provName} 전체 지역<Icon name="arrow-up-right" /></Link>
                    </div>
                    {nearbyCities.length > 0 && <>
                      <h3>주소가 인접 시·군에 있나요?</h3>
                      <div className="near-grid">{nearbyCities.map(neighbor =>
                        <Link key={neighbor.path} href={neighbor.path} className="near">{neighbor.label} 자동문 수리·설치 안내<Icon name="arrow-up-right" /></Link>
                      )}</div>
                    </>}
                    {nearbyDistrictPage && isPublicPath(nearbyDistrictPage.path) && <p className="b">
                      주소가 인접 자치구에 있다면 <Link href={nearbyDistrictPage.path}>{nearbyDistrictPage.region.name} 출장·점검 안내</Link>를 확인하세요.
                    </p>}
                  </>
                )}
              </section>
            ))}
            {!draft && g.province === 'gyeonggi' && g.service === 'repair' && <GyeonggiDirectory current={g.path} />}
            <div className="rd-cta">
              <div><p className="t">{g.region.short} 출장 상담</p><p className="d">{kind === 'install' ? '설치할 출입구와 실측 가능 시간을 알려 주세요.' : '고장 난 위치와 증상을 알려 주세요.'}</p></div>
              <a href={'tel:' + pinned} className="tel"><Icon name="phone" />{pinned}</a>
            </div>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
