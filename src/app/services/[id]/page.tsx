import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import PublicationLine from '@/components/PublicationLine';
import Icon from '@/components/Icon';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';
import { pageMeta } from '@/lib/seo';
import { SERVICES, serviceById, symsOf } from '@/content/services';
import { ALL_GUIDES } from '@/content/guides';
import { FAQ, SVCS } from '@/content/site-data';
import { isPublicPath, recordByPath } from '@/lib/registry';
import { publicationDates } from '@/lib/lastmod';
import { publicCases } from '@/lib/gate';
import { caseEvidenceForPage } from '@/content/branch-cases';
import { handbookArticles, handbookCategories, handbookPath } from '@/content/handbook';
import { INFO } from '@/lib/site';
import { SAFETY } from '@/content/gen/blocks-common';
import { REGIONS, type ServiceId } from '@/content/gen/compose';
import { regionPath } from '@/lib/links';
import { serviceJsonLd } from '@/lib/seo';
import { faqJsonLd } from '@/seo/entity-jsonld';
import { publishedCaseEntries } from '@/lib/server/case-directory';
import { CaseCardRow } from '@/components/CaseCards';
import AuthoredPageView from '@/components/AuthoredPage';
import { liveByPath } from '@/lib/server/content';
export const dynamicParams = true;
export function generateStaticParams() {
    return SERVICES.filter((s) => isPublicPath(s.path)).map((s) => ({ id: s.id }));
}
export async function generateMetadata({ params }: {
    params: Promise<{
        id: string;
    }>;
}): Promise<Metadata> {
    const { id } = await params;
    const s = serviceById(id);
    if (!s) {
        const a = (await liveByPath(`/services/${id}/`));
        return a ? pageMeta({ title: a.seoTitle || a.title, description: a.seoDesc || a.summary, path: a.path, authored: true, explicitDescription: !!a.seoDesc }) : {};
    }
    return isPublicPath(s.path) ? pageMeta({ title: s.title, description: s.description,
        descriptionContext: [s.lead, ...s.decision.map(item => item.d), ...s.procedure.map(item => item.d)], path: s.path }) : {};
}
export default async function ServiceDetail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { id } = await params;
    const s = serviceById(id);
    if (!s) {
        const a = (await liveByPath(`/services/${id}/`));
        if (a)
            return <AuthoredPageView p={a}/>;
        notFound();
    }
    if (!isPublicPath(s.path))
        notFound();
    const authoredCases = (await publishedCaseEntries()).filter(item => s.id === 'repair' || s.id === 'install' ? item.kind === s.id : item.service === s.id || !!item.serviceIds?.includes(s.id));
    const cases = publicCases().filter((c) => s.caseIds.includes(c.id));
    const fieldExamples = caseEvidenceForPage(s.path);
    const guides = ALL_GUIDES.filter((g) => s.guideIds.includes(g.id) && isPublicPath(g.path));
    const moreGuides = ALL_GUIDES.filter((g) => {
        if (s.guideIds.includes(g.id) || !isPublicPath(g.path)) return false;
        if ((s.id === 'install' && g.id === 'g18') || (s.id === 'repair' && g.id === 'g17')) return false;
        const primaryPublicService = g.serviceIds.map(serviceById).find((service) => service && isPublicPath(service.path));
        return primaryPublicService?.id === s.id;
    });
    const prioritySlugs = new Set(["quote-scope", "sensor-identification", "floor-level", "intermittent-log", "repeat-impact", "elderly-route", "locked-vs-closed", "one-button-fails", "mode-after-repair", "service-history", "motor-quote", "sensor-after-service", "demolition-scope", "sound-record", "bottom-scrape", "office-lobby", "visitor-entry", "switch-renovation", "opening-routine", "asset-register", "repair-or-replace", "sensor-condensation", "opening-measure", "motion-phase", "door-sticker-weight", "accessible-button-request", "access-hours", "switch-replacement-record", "power-label", "contractor-entry", "sensor-quote", "air-curtain", "sliding-space", "after-cleaning", "door-vibration", "children-route", "lost-card", "button-labels", "backup-power", "manual-storage", "afterhours-quote", "decorations", "work-sequence", "after-collision", "frame-loose", "clinic-reception", "access-controller-change", "button-pressure"]);
    const serviceCategories = handbookCategories.filter(c => c.service === (s.id === 'motor' ? 'repair' : s.id));
    const preparationGuides = handbookArticles.filter(a => prioritySlugs.has(a.slug) && serviceCategories.some(c => c.id === a.category));
    const card = SVCS.find((v) => v.id === s.id);
    // 지역 링크는 전 지역 나열 대신 우선 지역(본사 평택·수원·화성·용인) + 지역 근거가 있는 A 등급 페이지만. 나머지는 광역 허브에서 탐색
    const PRIORITY = ['r53', 'r38', 'r56', 'r48'];
    const linkSvc: ServiceId = s.id === 'install' ? 'install' : 'repair'; // 지역 센서·모터 페이지는 지역 수리 페이지(센서·모터·컨트롤러 절)로 통합됨
    const regionLinks = REGIONS.filter((r) => PRIORITY.includes(r.rid) || recordByPath(regionPath(r.province, r.rid, linkSvc).split('#')[0])?.qualityClass === 'A')
        .sort((a, b) => (PRIORITY.indexOf(a.rid) + 1 || 99) - (PRIORITY.indexOf(b.rid) + 1 || 99))
        .map((r) => ({ t: linkSvc === s.id ? r.short : `${r.short} 자동문 수리`, href: regionPath(r.province, r.rid, linkSvc) })).filter((x) => isPublicPath(x.href.split('#')[0])).slice(0, 8)
        .concat([{ t: '서울 전체 지역', href: '/areas/seoul/' }, { t: '경기 전체 지역', href: '/areas/gyeonggi/' }].filter((x) => isPublicPath(x.href.split('#')[0])));
    const hs = Array.from(s.id).reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
    const faqs = s.faqIdx.map(i => FAQ[i]).filter(Boolean);
    const isInstall = s.id === 'install';
    return (<PublicShell>
      <main className="page-narrow svcd">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '서비스', path: '/services/' }, { name: s.h1, path: s.path }]}
          schema={{ description: s.lead, entities: [serviceJsonLd(s), ...faqJsonLd(faqs)] }} />
        <span className="ic"><Icon name={s.icon}/></span>
        <h1>{s.h1}</h1>
        <section aria-label="핵심 요약"><p className="lede">{s.lead}</p></section>
        <PublicationLine {...publicationDates(recordByPath(s.path))} />
        {s.id === 'install' && <section id="machine" className="service-specialty">
          <h2>자동문 기계 설치·교체</h2>
          <p>오퍼레이터와 레일·행거롤러, 벨트·풀리의 상태를 점검해 교체 범위를 안내합니다. 기존 문짝과 문틀을 유지할 수 있는지, 전원과 컨트롤러의 호환 여부를 확인한 뒤 견적을 안내해 드려요.</p>
          <div className="related"><Link href="/cases/ansan-apartment-taeyang-operator/">구동기 교체 사례</Link><Link href="/handbook/motor-quote/">구동부 견적 안내</Link><Link href="/contact/#inquiry">설치·교체 상담</Link></div>
        </section>}
        {s.id === 'repair' && <section id="battery" className="service-specialty">
          <h2>비상배터리 설치·소방 설비 연동</h2>
          <p>정전 시 필요한 개방 방식과 기존 자동문의 전원·제어 장치, 소방 설비와의 연동 조건을 현장에서 확인합니다. 비상배터리 설치 또는 노후 배터리 교체가 필요한지 확인하고, 작업 범위와 시험 방법을 안내해 드려요.</p>
          <div className="related"><Link href="/cases/ansan-hanjin-backup-addition/">소방배터리 추가 설치 사례</Link><Link href="/handbook/backup-power/">비상전원 상담 준비</Link><Link href="/contact/#inquiry">비상배터리 상담</Link></div>
        </section>}
        {s.id === 'switch' && <section id="accessible" className="service-specialty">
          <h2>장애인 스위치 설치·교체</h2>
          <p>휠체어와 보행보조기 이용자가 쉽게 접근할 수 있는 위치, 버튼의 방식과 기존 자동문 제어 장치의 호환 여부를 확인합니다. 설치 위치와 배선 범위, 기존 스위치 교체 여부를 안내해 드려요.</p>
          <div className="related"><Link href="/cases/yongin-accessible-entrance-switch/">장애인 출입 버튼 교체 사례</Link><Link href="/handbook/accessible-button-request/">스위치 설치 상담 준비</Link><Link href="/contact/#inquiry">스위치 설치 상담</Link></div>
        </section>}
        {s.extra && s.extra.map((t, i) => <p key={i} className="lede" style={{ fontSize: 'var(--fs-b)', color: 'var(--g700)', marginBottom: 16 }}>{t}</p>)}
        <h2>작업 범위</h2>
        <ul className="checks">{s.scope.map((it) => <li key={it}><Icon name="check"/>{it}</li>)}</ul>
        {symsOf(s).length > 0 && (<>
            <h2>이런 증상이면 {card ? card.t : s.h1}를 확인해요</h2>
            <div className="sym-cards">
              {symsOf(s).map((y) => <div key={y.id} className="sym-card"><p className="t"><Icon name={y.icon}/>{y.t}</p><p className="d">{y.cause}</p></div>)}
            </div>
          </>)}
        <h2>{isInstall ? '자동문 설치는 어떤 순서로 진행하나요?' : '작업 절차'}</h2>
        {isInstall && <p>현장에서 실제 통행 폭과 문짝 이동 공간을 잰 뒤 편개·양개·스윙 중 설치 방식을 정합니다. 출입 장치와 전원, 철거·마감 범위를 확인해 견적을 확정하고, 시공 뒤 안전 감지와 개폐를 시험합니다.</p>}
        <ol className="proc">{s.procedure.map((p, i) => <li key={p.t}><i>{i + 1}</i><div><p className="t">{p.t}</p><p className="d">{p.d}</p></div></li>)}</ol>
        {s.id === 'install' && <p><Link href="/services/b2b/">자동문 B2B 협업 규격서에서 목공·금속·배선 공정 확인</Link></p>}
        <h2>수리·교체 판단</h2>
        <dl className="decide">{s.decision.map((d) => <div key={d.t}><dt className="t">{d.t}</dt><dd className="d">{d.d}</dd></div>)}</dl>
        {fieldExamples.length > 0 && <section>
          <h2>{s.id === 'install' ? '출입구 조건에 따라 달라진 설치 사례' : '증상과 점검 결과에 따라 달라진 수리 범위'}</h2>
          <div className="case-list-sm">{fieldExamples.map(example => <Link key={example.href} href={example.href} className="case-sm">
            <span className="tx"><span className="t" style={{ display: 'block' }}>{example.title}</span><span style={{ display: 'block', marginTop: 6 }}>{example.decision}</span></span>
            <Icon name="chevron-right" className="ch"/>
          </Link>)}</div>
        </section>}
        <div className="cost">
          <h2>{isInstall ? '자동문 설치 견적에는 무엇이 포함되나요?' : '비용'}</h2>
          {s.id === 'install' ? <p>출입구 사진과 대략 치수로 공사 범위를 안내하고, 현장 실측으로 설치 견적을 확정합니다. 철거·마감과 전원 공사까지 비교하려면 <Link href="/guides/g18/">자동문 설치 비용과 견적 항목</Link>을 확인하세요.</p>
            : <p>출장비 {INFO.fee} · 부품비와 작업비는 현장 점검 후 먼저 안내해 드려요. 비용에 영향을 주는 조건:</p>}
          <ul>{s.quoteFactors.map((f) => <li key={f}>{f}</li>)}</ul>
          {s.id === 'repair' && <p><Link href="/guides/g17/">출장비·부품비·작업비를 구분하는 자동문 수리 견적 기준</Link></p>}
        </div>
        <h2>상담 때 알려주시면 빨라요</h2>
        <ul className="checks">{s.customerInfo.map((it) => <li key={it}><Icon name="check"/>{it}</li>)}</ul>
        {fieldExamples.length > 0 && <p><Link href="/contact/#photo">{s.id === 'install' ? '출입구 사진으로 설치 상담하기' : '고장 부위 사진으로 수리 상담하기'}</Link></p>}
        <div className="ev"><b>취급·서비스 안내</b>{s.evidence.join(' · ')}</div>
        <h2>기다리는 동안 안전하게</h2>
        <p className="lede" style={{ fontSize: 'var(--fs-b)' }}>{SAFETY[hs % SAFETY.length]}</p>
        <h2>{card ? card.t : s.h1} 시공사례</h2>
        {cases.length || authoredCases.length ? (<div className="case-list-sm">
            {authoredCases.map(item => <CaseCardRow key={item.href} item={item} />)}
            {cases.map((c) => (<Link key={c.id} href={`/cases/${c.id}/`} className="case-sm">
                <span className="th"><img src={c.img} alt={`${c.place} ${c.title}`} loading="lazy" width={800} height={600} className="img-cover"/></span>
                <span className="tx"><span className="k" style={{ display: 'block' }}>{c.place}</span><span className="t" style={{ display: 'block' }}>{c.title}</span></span>
                <Icon name="chevron-right" className="ch"/>
              </Link>))}
          </div>) : <p className="empty-note">아직 등록된 {card ? card.t : s.h1} 시공사례가 없어요.</p>}
        {guides.length > 0 && (<>
            <h2>관련 증상 가이드</h2>
            <div className="sym-cards">{guides.map((g) => <Link key={g.id} href={g.path} className="sym-card" style={{ textDecoration: 'none', color: 'var(--ink)' }}><p className="t">{g.h1}<span style={{ marginLeft: 'auto', fontSize: 'var(--fs-c)', color: 'var(--blue-t)' }}>가이드 →</span></p><p className="d">{g.question} — {g.answer}</p></Link>)}</div>
          </>)}
        {moreGuides.length > 0 && <section>
          <h2>{s.id === 'install' ? '출입구별 설치 가이드' : '증상별 점검 가이드'}</h2>
          <div className="related">{moreGuides.map((g) => <Link key={g.id} href={g.path}>{g.h1}<Icon name="arrow-right" size={14} /></Link>)}</div>
        </section>}
        {preparationGuides.length > 0 && <section aria-label="서비스별 상담 준비 안내"><h2>현장 조건에 맞는 상담 준비</h2>
          <div className="related">{preparationGuides.map(a => <Link key={a.slug} href={handbookPath(a.slug)}>{a.title}</Link>)}</div>
          <p><Link href="/handbook/">설치·관리 실무 안내 전체 보기 →</Link></p>
        </section>}
        {regionLinks.length > 0 && (<><h2>지역별 {s.h1} 안내</h2><p className="lede" style={{ fontSize: 'var(--fs-b)', marginBottom: 12 }}>평택 본사에서 서울 25개 자치구와 경기 31개 시·군 전역에 출장해요. 지역 페이지에서 현장 특성과 출장 범위를 확인하세요.</p><div className="related">{regionLinks.map((r) => <Link key={r.href} href={r.href}>{r.t}</Link>)}</div></>)}
        <h2>관련 서비스</h2>
        <div className="related">{s.relatedServices.map((id) => serviceById(id)).filter((x) => x && isPublicPath(x.path)).map((x) => <Link key={x!.id} href={x!.path}>{x!.h1}<Icon name="arrow-right" size={14}/></Link>)}</div>
        {faqs.length > 0 && <section>
          <h2>자주 묻는 질문</h2>
          {faqs.map((f) => <article key={f.q} className="faq-item"><h3>{f.q}</h3><p>{f.a}</p></article>)}
        </section>}
        <div className="cta-box">
          <p className="q">{card ? card.t : s.h1} 문제로 고민 중이세요?</p>
          <TelLink className="btn btn-primary"><Icon name="phone" size={20}/>전화 상담 <RollingPhone h={24}/></TelLink>
          <Link href="/contact/#inquiry" className="btn btn-g100">문의 남기기</Link>
        </div>
      </main>
    </PublicShell>);
}

export const dynamic = 'force-dynamic';
