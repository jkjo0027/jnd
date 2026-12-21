import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';
import { fieldArticleJsonLd, pageMeta } from '@/lib/seo';
import { answerSummary } from '@/lib/search-description';
import { publicCases, caseById } from '@/lib/gate';
import { CASE_DETAILS, CASE_PHOTO_SIZE } from '@/content/case-details';
import CaseDecisionLinks from '@/components/CaseDecisionLinks';
import PublicationLine from '@/components/PublicationLine';
import { areaCasePath, publicAreaCases } from '@/content/area-records';
import { branchCasePath, casePartGroups, casesForPartGroup, publicBranchCases, type BranchCase } from '@/content/branch-cases';
import { partGroups } from '@/content/parts';
import { SVCS } from '@/content/site-data';
import { SERVICES } from '@/content/services';
import { isPublicPath, recordByPath } from '@/lib/registry';
import { publicationDates } from '@/lib/lastmod';
import { handbookArticle, handbookEditorial, handbookPath } from '@/content/handbook';
import { gyeonggiRegionForCase } from '@/content/gyeonggi-fieldwork';
import { GYEONGGI } from '@/content/gen/regions-gyeonggi';
import { neighborhoodPath, neighborhoodsFor } from '@/content/local-neighborhoods';
import { documentedCaseLocations } from '@/content/regional-service-evidence';
import { regionLink } from '@/lib/links';
import AuthoredPageView from '@/components/AuthoredPage';
import { liveByPath } from '@/lib/server/content';
import { newestCaseFirst, registeredCase } from '@/lib/case-order';
const caseNotes: Record<string, { description: string; guide: string }> = {
    c1: { description: '용인 양지읍 빌라에서 문이 간헐적으로 열리지 않았습니다. 구동장치를 점검한 뒤 무선터치 스위치만 교체하고 반복 작동을 확인했습니다.', guide: 'switch-replacement-record' },
    c2: { description: '서울 시흥동 빌라에서 닫히던 문이 반복해서 열렸습니다. 안전빔 계통을 점검하고 센서 렌즈를 교체해 문이 끝까지 닫히는지 확인했습니다.', guide: 'sensor-identification' },
    c3: { description: '서울 용산 쇼핑몰 주차장에서 자동문이 충격음을 내며 저절로 열렸습니다. 컨트롤러를 교체한 뒤 반복 개폐 시험으로 동작을 확인했습니다.', guide: 'repeat-impact' },
    c4: { description: '화성 동탄 지식산업센터에서 기존 방화문을 유지하고 안쪽에 편개형 자동문을 설치했습니다. 카드리더기와 안팎의 무선터치 스위치를 연동했습니다.', guide: 'visitor-entry' },
    c5: { description: '성남 지식산업센터 사무실에서 방화문 입구의 폭을 실측하고 블랙스텐 프레임과 투명유리로 이중슬라이딩 자동문을 설치했습니다.', guide: 'sliding-space' },
    c6: { description: '안양 신규 입점 상가의 여닫이 유리문을 편개형 자동문으로 교체했습니다. 유리 안팎에 무선터치 스위치를 부착해 별도 타공 없이 마감했습니다.', guide: 'demolition-scope' },
    c7: { description: '경기광주 주택상가의 인테리어 공사 중 출입구를 실측하고 스테인리스 프레임과 투명유리로 자동문을 새로 설치했습니다.', guide: 'opening-measure' },
    c8: { description: '화성 교회에서 어르신들이 열기 힘들었던 강화도어 두 짝을 편개형 자동문으로 교체하고 기존 바닥 힌지 자리를 마감했습니다.', guide: 'elderly-route' },
};
const casePlace = (c: NonNullable<ReturnType<typeof caseById>>) => c.id === 'c1' ? '용인 처인구 양지읍 빌라' : c.place;
/** 레지스트리 사례는 빌드 시 생성, 운영자가 관리자에서 발행한 사례는 요청 시 저장소에서 찾는다(없으면 404) */
export const dynamicParams = true;
export function generateStaticParams() {
    return [...publicCases().map(c => ({ id: c.id })), ...publicAreaCases().map(c => ({ id: c.slug })), ...publicBranchCases.map(c => ({ id: c.slug }))];
}
export async function generateMetadata({ params }: {
    params: Promise<{
        id: string;
    }>;
}): Promise<Metadata> {
    const { id } = await params;
    const c = caseById(id);
    if (!c) {
        const record = publicAreaCases().find(x => x.slug === id);
        if (record) return pageMeta({ title: record.title, description: record.summary,
            descriptionContext: [record.work, record.request, ...record.handoff], path: areaCasePath(record.slug), article: true });
        const branchCase = publicBranchCases.find(x => x.slug === id);
        if (branchCase) return pageMeta({ title: branchCase.title, description: branchCase.summary,
            descriptionContext: [branchCase.work, branchCase.result, branchCase.handoff], path: branchCasePath(id), article: true });
        const a = (await liveByPath(`/cases/${id}/`));
        const photo = a?.photos[0];
        const image = photo ? { src: `/uploads/${photo.id}-${photo.sizes.at(-1)}.webp`, alt: photo.alt } : undefined;
        return a ? pageMeta({ title: a.seoTitle || a.title, description: a.seoDesc || a.summary, path: a.path, authored: true, explicitDescription: !!a.seoDesc, image, article: true,
            dates: { publishedAt: a.publishedAt ?? undefined, modifiedAt: a.updatedAt } }) : {};
    }
    const headline = `${casePlace(c)} ${c.title}`;
    return pageMeta({ title: `${headline} 시공사례 | 제이앤디시스템`, description: caseNotes[id]?.description ?? `${headline}. ${c.res}`,
        descriptionContext: [c.check, c.act, c.res, CASE_DETAILS[id]?.preparation],
        path: `/cases/${c.id}/`, article: true, image: { src: c.img, alt: headline } });
}
export default async function CaseDetail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { id } = await params;
    const c = caseById(id);
    if (!c) {
        const record = publicAreaCases().find(x => x.slug === id);
        if (record) return <ArchivedCase record={record}/>;
        const branchCase = publicBranchCases.find(x => x.slug === id);
        if (branchCase) return <BranchCaseDetail record={branchCase}/>;
        const a = (await liveByPath(`/cases/${id}/`));
        if (a)
            return <AuthoredPageView p={a}/>;
        notFound();
    }
    const detail = CASE_DETAILS[id];
    const relatedArticles = (detail?.guides || []).map(handbookArticle).filter(a => !!a);
    const guide = caseNotes[id] && handbookArticle(caseNotes[id].guide);
    const svcCard = SVCS.find((v) => v.id === c.svc);
    const svcPage = SERVICES.find((s) => s.id === c.svc && isPublicPath(s.path));
    const others = publicCases().filter(x => x.id !== c.id && x.kind === c.kind)
        .sort((a, b) => newestCaseFirst(registeredCase(`/cases/${a.id}/`), registeredCase(`/cases/${b.id}/`)))
        .slice(0, 3);
    const rl = regionLink(c.province, c.regionId);
    const neighborhoods = c.regionId ? caseNeighborhoods(c.regionId, rl.href, c.id) : [];
    const path = `/cases/${c.id}/`;
    const headline = `${casePlace(c)} ${c.title}`;
    const [width, height] = CASE_PHOTO_SIZE[c.id] ?? [];
    const article = fieldArticleJsonLd({ path, headline, description: caseNotes[id]?.description ?? c.res,
        section: c.kind === 'repair' ? '자동문 수리' : '자동문 설치·교체', image: c.img, mentions: [c.svcT] });
    const steps = [{ k: c.kind === 'repair' ? '증상' : '설치 요청', v: c.sym, icon: 'circle-alert', n: '01' }, { k: '점검', v: c.check, icon: 'search', n: '02' }, { k: '조치', v: c.act, icon: 'wrench', n: '03' }, { k: '결과', v: c.res, icon: 'circle-check', n: '04' }];
    return (<PublicShell>
      <main className="page-narrow cased">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '시공사례', path: '/cases/' }, { name: c.title, path }]} schema={{ name: headline, description: caseNotes[id]?.description ?? c.res, entities: [article] }} />
        <p className="k">{svcCard?.t || c.svcT} 작업 기록</p>
        <h1>{headline}</h1>
        <p className="lede">{answerSummary(caseNotes[id]?.description ?? c.sym, c.res, c.act)}</p>
        <PublicationLine {...publicationDates(recordByPath(path))} />
        <figure className="field-photo">
          <div className="photo"><img src={c.img} alt={headline} width={width} height={height} fetchPriority="high" className="img-cover"/></div>
          {detail && <figcaption>{detail.caption}</figcaption>}
        </figure>
        <ol className="steps4">{steps.map((t) => <li key={t.k}><span className="ic"><Icon name={t.icon}/></span><div><p className="kk">{t.n} {t.k}</p><p className="v">{t.v}</p></div></li>)}</ol>
        <h2>현장 정보</h2>
        <dl className="meta">
          <dt>현장 유형</dt><dd>{casePlace(c)}</dd>
          <dt>지역</dt><dd>{c.city}{c.gu !== '전체' ? ' ' + c.gu : ''} (익명화)</dd>
          <dt>제품·부품</dt><dd>{c.brand} · {c.svcT}</dd>
          <dt>작업 구분</dt><dd>{c.kind === 'repair' ? '수리' : '설치·교체'}</dd>
          {guide && <><dt>관련 안내</dt><dd><Link href={handbookPath(guide.slug)}>{guide.title}</Link></dd></>}
        </dl>
        {detail && <section aria-label="현장별 작업 상세">
          <h2>이 현장의 작업 범위</h2><p className="lede" style={{ fontSize: 'var(--fs-b)' }}>{detail.explanation}</p>
          <dl className="meta">{detail.facts.map(([label, value]) => <div key={label} style={{ display: 'contents' }}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <h2>비슷한 현장을 상담할 때</h2><p className="lede" style={{ fontSize: 'var(--fs-b)' }}>{detail.preparation}</p>
          <div className="case-list-sm">{relatedArticles.map(a => <Link className="case-sm" key={a.slug} href={handbookPath(a.slug)}><span className="tx"><strong>{a.title}</strong><span style={{ display: 'block', marginTop: 6 }}>{a.answer}</span></span><Icon name="chevron-right" /></Link>)}</div>
        </section>}
        <CaseDecisionLinks id={id}/>
        <div className="cta-box">
          <p className="q">{c.kind === 'repair' ? '같은 증상으로 고민 중이세요?' : '비슷한 출입구에 자동문 설치를 알아보고 계세요?'}</p>
          <TelLink className="btn btn-primary"><Icon name="phone" size={20}/>전화 상담 <RollingPhone h={24}/></TelLink>
          {svcPage && <Link href={svcPage.path} className="btn btn-outline">{svcPage.h1} 안내</Link>}
          <Link href={rl.href} className="btn btn-outline">{c.area} 지역 안내 보기</Link>
          {neighborhoods.map(local => <Link key={local.href} href={local.href} className="btn btn-outline">{local.name} 자동문 출장 안내</Link>)}
        </div>
        {others.length > 0 && (<>
            <h2>다른 사례</h2>
            <div className="case-list-sm">
              {others.map((o) => (<Link key={o.id} href={`/cases/${o.id}/`} className="case-sm">
                  <span className="th" style={{ width: 56, height: 56 }}><img src={o.img} alt={`${o.place} ${o.title}`} loading="lazy" width={800} height={600} className="img-cover"/></span>
                  <span className="tx"><span className="k" style={{ display: 'block' }}>{o.place}</span><span className="t" style={{ display: 'block' }}>{o.title}</span></span>
                </Link>))}
            </div>
          </>)}
      </main>
    </PublicShell>);
}

export const dynamic = 'force-dynamic';

function caseNeighborhoods(rid: string, cityPath: string, slug: string) {
    return neighborhoodsFor(rid).filter(local => local.cases.includes(slug))
        .map(local => ({ name: local.name, href: neighborhoodPath(cityPath, local.name) }))
        .filter(local => isPublicPath(local.href));
}

function CaseConsultation({ guide }: { guide: ReturnType<typeof handbookArticle> }) {
    if (!guide) return null;
    const detail = handbookEditorial(guide.slug);
    return <section aria-label="비슷한 출입문에서 비교할 조건">
      <h3><Link href={handbookPath(guide.slug)}>{guide.title}</Link></h3>
      <p>{guide.answer}</p>
      {detail && <p>{detail.explanation}</p>}
      <ul>{guide.checks.map(check => <li key={check}>{check}</li>)}</ul>
      {detail && <dl className="meta">{detail.comparisons.map(row => <div key={row.situation} style={{ display: 'contents' }}>
        <dt>{row.situation}</dt><dd>{row.nextStep}</dd>
      </div>)}</dl>}
      <p>{guide.decision}</p>
    </section>;
}

const confirmedCaseParts: Record<string, { href: string; label: string }> = {
  'byeongjeom-glass-door-lock': { href: '/equipment/parts/155/', label: 'RC-300의 카드 규격과 기존 잠금장치 확인 항목' },
  'suwon-industrial-center-ps100': { href: '/equipment/parts/244/', label: 'PS-100 감지 범위와 유선·무선 교체 조건' },
};

const caseFollowup: Record<string, string> = {
  'incheon-error4-idler-pulley': '이 작업에서 보존한 부품은 모터입니다. 다른 현대자동문에 같은 오류가 보이면 표시 숫자와 문이 멈춘 위치를 함께 전달하고, 점검을 통해 실제 손상 부위를 확인해 주세요.',
  'seongnam-public-tc500': 'TC-500을 찾는 경우 기존 장치가 상부 감지용인지 확인하세요. 이 현장에서는 해당 센서 한 개를 교체한 뒤 사용자가 다가갔을 때 열리고 통행 후 닫히는 동작을 각각 확인했습니다.',
};

function BranchCaseDetail({ record }: { record: BranchCase }) {
    const path = branchCasePath(record.slug);
    const confirmedPart = confirmedCaseParts[record.slug];
    const article = fieldArticleJsonLd({ path, headline: record.title, description: record.summary,
      section: record.kind === 'repair' ? '자동문 수리' : '자동문 설치·교체', mentions: [record.equipment] });
    const category = casePartGroups[record.category] ?? record.category;
    const group = partGroups[category];
    const guide = group && handbookArticle(group.guide);
    const cases = casesForPartGroup(category);
    const position = cases.findIndex(item => item.slug === record.slug);
    const related = cases.length > 1 && position >= 0
      ? [...new Set([cases[(position + 1) % cases.length], cases[(position + cases.length - 1) % cases.length]])]
      : [];
    const rid = gyeonggiRegionForCase(record.slug);
    const region = GYEONGGI.find(item => item.rid === rid);
    const city = region && regionLink('gyeonggi', region.rid);
    const neighborhoods = region && city?.published ? caseNeighborhoods(region.rid, city.href, record.slug) : [];
    const documentedLocations = documentedCaseLocations(record.slug)
      .filter(location => isPublicPath(location.href) && !neighborhoods.some(local => local.href === location.href));
    return <PublicShell>
      <main className="page-narrow cased">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '시공사례', path: '/cases/' }, { name: record.title, path }]} schema={{ description: record.summary, entities: [article] }} />
        <p className="k">{record.kind === 'repair' ? '수리 기록' : '설치·교체 기록'} · {record.equipment}</p>
        <h1>{record.title}</h1>
        <p className="lede">{answerSummary(record.summary, record.result, record.work)}</p>
        <dl className="meta">
          <dt>설비·교체 내역</dt><dd>{record.equipment}</dd>
          <dt>작업 구분</dt><dd>{record.kind === 'repair' ? '수리' : '설치·교체'}</dd>
          <dt>원문 게시일</dt><dd><time dateTime={record.posted}>{record.posted}</time></dd>
        </dl>
        <h2>현장 점검과 작업 범위</h2>
        <p>{record.work}</p>
        <h2>작업 뒤 확인한 내용</h2>
        <p>{record.result}</p>
        {caseFollowup[record.slug] && <p>{caseFollowup[record.slug]}</p>}
        {confirmedPart && isPublicPath(confirmedPart.href) && <p><Link href={confirmedPart.href}>{confirmedPart.label}</Link></p>}
        <h2>비슷한 현장에서 상담할 때</h2>
        <p>{record.handoff}</p>
        <CaseConsultation guide={guide} />
        {record.slug === 'ansan-e3-floor-drag' && <p><Link href="/contact/#photo">문이 바닥에 닿는 위치를 사진으로 상담하기</Link></p>}
        <p className="ref-note"><a href={record.source}>제이앤디시스템 화성점 원문과 현장 사진 보기</a></p>
        {(city?.published || documentedLocations.length > 0) && <section aria-label="이 사례의 출장 지역">
          <h2>같은 지역의 출장 안내</h2>
          <div className="related">
            {region && city?.published && <Link href={city.href}>{region.short} 자동문 수리·설치</Link>}
            {neighborhoods.map(local => <Link key={local.href} href={local.href}>{local.name} 자동문 출장 안내</Link>)}
            {documentedLocations.map(local => <Link key={local.href} href={local.href}>{local.name} 자동문 출장 안내</Link>)}
          </div>
        </section>}
        <div className="cta-box">
          <Link href={record.kind === 'repair' ? '/services/repair/' : '/services/install/'} className="btn btn-outline">서비스 안내</Link>
          {group && <Link href={`/equipment/#parts-${category}`} className="btn btn-outline">{group.title} 확인</Link>}
          {guide && <Link href={handbookPath(guide.slug)} className="btn btn-outline">{guide.title}</Link>}
        </div>
        {related.length > 0 && <section aria-label="관련 작업 사례">
          <h2>관련 작업 사례</h2>
          <div className="case-list-sm">{related.map(item => <Link key={item.slug} className="case-sm" href={branchCasePath(item.slug)}>
            <span className="tx"><strong>{item.title}</strong><span style={{ display: 'block' }}>{item.summary}</span></span>
          </Link>)}</div>
        </section>}
      </main>
    </PublicShell>;
}

function ArchivedCase({ record }: { record: ReturnType<typeof publicAreaCases>[number] }) {
    const path = areaCasePath(record.slug);
    const article = fieldArticleJsonLd({ path, headline: record.title, description: record.summary, section: '자동문 설치·교체' });
    const region = regionLink('gyeonggi', record.rid);
    const guide = handbookArticle(record.guide);
    return <PublicShell>
      <main className="page-narrow cased">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '시공사례', path: '/cases/' }, { name: record.title, path }]} schema={{ description: record.summary, entities: [article] }} />
        <h1>{record.title}</h1>
        <p className="lede">{answerSummary(record.summary, record.request, record.work)}</p>
        <h2>설치 요청</h2>
        <p>{record.request}</p>
        <h2>현장 확인과 작업</h2>
        <p>{record.work}</p>
        <h2>시공 사양</h2>
        <dl className="meta">{record.facts.map(([label, value]) => <div key={label} style={{ display: 'contents' }}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}</dl>
        <h2>비슷한 현장에서 상담할 때</h2>
        <ul>{record.handoff.map(item => <li key={item}>{item}</li>)}</ul>
        <CaseConsultation guide={guide} />
        <p className="ref-note">출처 · {record.source}</p>
        <div className="cta-box">
          <Link href="/services/install/" className="btn btn-outline">설치 작업 절차 보기</Link>
          <Link href={region.href} className="btn btn-outline">출장 지역 안내</Link>
          {guide && <Link href={handbookPath(guide.slug)} className="btn btn-outline">{guide.title}</Link>}
        </div>
      </main>
    </PublicShell>;
}
