import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { nextPartInCategory, partGroups, partPath, partVariants, publicParts, type CatalogPart } from '@/content/parts';
import { partComparisons } from '@/content/part-comparisons';
import { branchCasePath, casesForPartGroup, publicBranchCases } from '@/content/branch-cases';
import { fieldArticleJsonLd, pageMeta } from '@/lib/seo';
import { answerSummary } from '@/lib/search-description';
import { handbookArticle, handbookPath } from '@/content/handbook';
import partEditorial from '@/content/part-editorial.json';
import partPhotoOverrides from '@/content/part-photo-overrides.json';
import { faqJsonLd } from '@/seo/entity-jsonld';
import '../../../handbook/handbook.css';

import { comparisons, comparisonPath } from '@/content/catalog-comparisons';
import { catalogIdentity, catalogOptionReason, individualListingNotes, listingCheck, partChecklist } from '@/content/catalog-intake';
import { catalogEvidence, documentedAlternatives, listingIntake, partDecision, usesPartEvidence } from '@/content/catalog-evidence';

type Editorial = {
  lead: string;
  decision: string;
  verification?: string;
  specs?: { label: string; value: string; source: string }[];
  references?: { id: string; reason: string }[];
  cases?: string[];
  faq?: { q: string; a: string }[];
};
const editorialById: Record<string, Editorial | undefined> = partEditorial;
const localPartPhoto: Record<string, string | undefined> = partPhotoOverrides;
const catalogSearchTitles: Record<string, string> = {
  '68': '순흥전기 SH-1220CN·SH-24122CN 어댑터 12V 2A',
  '98': '태양 SUN-4500BT 비상배터리 | SUN-3500용',
  '99': '태양 SUN-5000BT 비상배터리 | SUN-4000용',
  '63': '태양 SUN-2500·3500·4000 호환 안전빔 렌즈·케이블',
  '127': '태양 SUN-2500·3500·4000 정품 안전빔 렌즈·케이블',
  '332': '태양 M-224 리모컨 2개·SUN-205K 수신기 세트',
  '365': 'TC-2400 무선리모컨 2개·TC-2400 RX 수신기 세트',
  '372': 'H&T HT-SPRING 리모컨·HT-BR100 수신기 세트',
  '376': '현대 HD-NWR 무선스위치·HD-N100WR 수신기 세트',
  '378': 'YC-UT-T1-MG 근접센서·SD-RX1 수신기 세트',
  '383': 'GN-W IR Mini 근접센서·GN-IR WR 수신기 세트',
  '385': 'SM6-TC-2600 리모컨·TC-2500RX 수신기 세트',
  '388': 'H&T HT-FT3 리모컨 2개·HT-FR3 수신기 세트',
  '404': '태양 S-TOL1707 무선스위치·S-REL-1707 수신기 세트',
  '405': '태양 SUN-2500·3500·4000 안전센서 호환 케이블',
  '414': '태양 SUN-2500·3500·4000 안전센서 정품 케이블',
  '504': '건일 KI-BLUE 2026년형 편개 구동장치 2300mm',
};

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => publicParts.map(part => ({ id: part.id }));

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const part = publicParts.find(item => item.id === id);
  if (!part) return {};
  const group = partGroups[part.category];
  const editorial = editorialById[id];
  const comparison = partComparisons[id];
  return pageMeta({
    title: catalogSearchTitles[id] ?? (part.title.length >= 25 ? part.title : `${part.title} 식별과 점검`),
    description: editorial?.lead ?? comparison?.check ?? `${part.title}의 사진과 판매 목록 표기를 확인하세요.`,
    descriptionContext: [editorial?.decision, editorial?.verification, comparison?.check, group.compare, group.record, group.role],
    path: partPath(id),
    image: { src: localPartPhoto[id] ?? part.photo, alt: `${part.title} 제이앤디몰 제품 사진` },
  });
}

export default async function CatalogPartPage({ params }: Props) {
  const { id } = await params;
  const part = publicParts.find(item => item.id === id);
  if (!part) notFound();
  const group = partGroups[part.category];
  const comparison = partComparisons[id];
  const editorial = editorialById[id];
  const guide = handbookArticle(group.guide);
  const variants = comparison?.alternatives.length
    ? comparison.alternatives.flatMap(peer => publicParts.filter(item => item.id === peer))
    : partVariants(part).slice(0, 2);
  const relatedPairs = comparisons.filter(item => item.left.id === id || item.right.id === id);
  const brand = part.brand;
  const useEvidence = usesPartEvidence(id);
  const evidence = catalogEvidence(part);
  const decision = partDecision(part);
  const intake = listingIntake(part);
  const documented = documentedAlternatives(part).filter(({item}) => !evidence.links.some(row => row.item.id === item.id));
  const { rows: identity, others } = catalogIdentity(part);
  const checks = partChecklist(part.category).filter((_, index) => index !== (others.length ? 0 : 2));
  const photo = localPartPhoto[id] ?? part.photo;
  const description = answerSummary(editorial?.lead ?? comparison?.check ?? `${part.title}의 제품 표기를 확인하세요.`,
    editorial?.decision, group.compare, group.record);
  const sourcedCases = editorial?.cases?.flatMap(path =>
    publicBranchCases.filter(record => branchCasePath(record.slug) === path)) ?? [];
  const references = editorial?.references?.flatMap(ref =>
    publicParts.filter(part => part.id === ref.id).map(part => ({ ...ref, title: part.title }))) ?? [];
  const comparedIds = new Set((references.length ? references : variants).map(item => item.id));
  const peers = [...new Set([nextPartInCategory(part), nextPartInCategory(part, -1)])]
    .filter((peer): peer is CatalogPart => peer !== undefined && !comparedIds.has(peer.id));
  const relatedCase = brand
    ? casesForPartGroup(part.category).find(record => record.equipment.includes(brand))
    : undefined;
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[
      { name: '홈', path: '/' },
      { name: '장비 모델 확인', path: '/equipment/' },
      { name: part.title, path: partPath(id) },
    ]} schema={{ description, entities: [{
      ...fieldArticleJsonLd({ path: partPath(id), headline: part.title, description, section: group.title, image: photo }),
      '@type': 'TechArticle',
      about: { '@type': 'Thing', name: part.title, identifier: id, url: part.source },
    }, ...faqJsonLd(editorial?.faq ?? [])] }} />
    <p className="handbook-eyebrow">{group.title}</p>
    <h1>{part.title}</h1>
    <p className="handbook-lead">{description}</p>
    <section className="handbook-topic">
      <h2>{editorial ? '교체 범위를 어떻게 정하나요?' : '기존 부품과 대조할 정보'}</h2>
      {editorial && <p>{editorial.decision}</p>}
      {editorial?.verification && <p>{editorial.verification}</p>}
      {comparison && !description.includes(comparison.check) && <p>{comparison.check}</p>}
      <figure className="equipment-photo">
        {/* The same business publishes this product photo in its public Cafe24 catalog. */}
        <img src={photo} alt={`${part.title} 제이앤디몰 제품 사진`} width={520} height={364} referrerPolicy="no-referrer"/>
        <figcaption><a href={part.source}>제이앤디몰 제품 사진</a> · {part.models.length > 0 ? part.models.join(' · ') : part.title}</figcaption>
      </figure>
      <dl className="equipment-facts">
        <dt>제품 표기</dt><dd>{part.title}</dd>
        {part.brand && <><dt>브랜드</dt><dd>{part.brand}</dd></>}
        {part.models.length > 0 && <><dt>목록에 적힌 모델</dt><dd>{part.models.join(' · ')}</dd></>}
        {part.variants.length > 0 && <><dt>표기된 구성과 옵션</dt><dd>{part.variants.join(' · ')}</dd></>}
        <dt>공개 원자료</dt><dd><a href={part.source}>제이앤디몰에서 해당 제품 상세 보기</a> · 상품 번호 {id}</dd>
      </dl>
      {!!editorial?.specs?.length && <>
        <h2>공개 자료에서 확인되는 항목</h2>
        <dl className="equipment-facts">{editorial.specs.map(spec => <div key={spec.label} style={{ display: 'contents' }}>
          <dt>{spec.label}</dt><dd>{spec.value}</dd>
        </div>)}</dl>
        <ul className="handbook-checks">{[...new Set(editorial.specs.map(spec => spec.source))].map(source =>
          <li key={source}><a href={source}>원자료에서 내용 확인</a></li>)}</ul>
      </>}
      <h2>{part.models[0] ?? group.title} 주문서에는 무엇을 적어야 하나요?</h2>
      {!useEvidence && <p>{listingCheck(part)}</p>}
      {individualListingNotes[id] && <p>{individualListingNotes[id]}</p>}
      {useEvidence ? <><dl className="equipment-facts">
        {intake.map(([label, value]) => <div key={label} style={{ display: 'contents' }}><dt>{label}</dt><dd>{value}</dd></div>)}
        <dt>고장 접수</dt><dd>{decision.isolate}</dd>
      </dl>
      {decision.tags.length > 0 ? <p>{decision.tags[0]}</p> : <p>{decision.compare}</p>}
      {evidence.links.length > 0 && <>
        <h2>{evidence.model} 표기가 있는 다른 판매 구성</h2>
        <dl className="equipment-facts">{evidence.links.map(({ item, shared, differences, role }) => <div key={item.id} style={{ display: 'contents' }}>
          <dt><Link href={partPath(item.id)}>{item.title}</Link></dt>
          <dd>{shared} 표기가 함께 확인됩니다. 별도 공급 항목은 {role}{differences.length ? ` · ${differences.join('·')}` : ''}입니다.</dd>
        </div>)}</dl>
        <p>상품 목록에서 함께 나타나는 모델 표기입니다. 기존 장치와 교차 사용할 때는 장착 방식과 실제 공급 구성까지 확인하세요.</p>
      </>}
      {documented.length > 0 && <section>
        <h2>공급 범위를 더 좁혀 볼 때 참고할 품목</h2>
        <dl className="equipment-facts">{documented.map(({item, basis, distinct, detail}) => <div key={item.id} style={{ display: 'contents' }}>
          <dt><Link href={partPath(item.id)}>{item.title}</Link></dt>
          <dd>{basis}{distinct.length > 0 && ` · 구성 구분 ${distinct.join('·')}`}{detail && <p>{detail}</p>}</dd>
        </div>)}</dl>
      </section>}
      </> : <>
        <dl className="equipment-facts">{[...identity, ...checks].map(([label, guidance]) => <div key={label} style={{ display: 'contents' }}>
          <dt>{label}</dt><dd>{guidance}</dd>
        </div>)}</dl>
        <p>{group.record}</p>
        {others.length > 0 && <ul className="handbook-checks">{others.map(other => <li key={other.id}>
          <Link href={partPath(other.id)}>{other.title}</Link><p>{catalogOptionReason(part, other)}</p>
        </li>)}</ul>}
      </>}
      {references.length > 0 ? <>
        <h2>주문 전에 비교할 부품</h2>
        <ul className="handbook-checks">{references.map(ref => <li key={ref.id}>
          <Link href={partPath(ref.id)}>{ref.title}</Link><p>{ref.reason}</p>
        </li>)}</ul>
      </> : variants.length > 0 && <>
        <h2>함께 대조할 부품</h2>
        <ul className="handbook-checks">{variants.map(item => <li key={item.id}>
          <Link href={partPath(item.id)}>{item.title}</Link>
        </li>)}</ul>
      </>}
      {peers.length > 0 && <section>
        <h2>{group.title} 목록에서 함께 확인할 품목</h2>
        <ul className="handbook-checks">{peers.map(peer => <li key={peer.id}>
          <Link href={partPath(peer.id)}>{peer.title}</Link>
        </li>)}</ul>
      </section>}
      {relatedPairs.length > 0 && <section><h2>다른 부품과 사양 비교</h2><ul>{relatedPairs.map(pair => {
        const peer = pair.left.id === id ? pair.right : pair.left;
        return <li key={pair.slug}><Link href={comparisonPath(pair.slug)}>{peer.title}와 비교</Link></li>;
      })}</ul></section>}
      <div className="handbook-links">
        <Link href={`/equipment/#parts-${part.category}`}>{group.title} 선택 기준과 목록</Link>
        {guide && <Link href={handbookPath(guide.slug)}>{guide.title}</Link>}
        <Link href="/contact/#inquiry">점검 문의</Link>
      </div>
    </section>
    {sourcedCases.length > 0 ? <section className="handbook-category">
      <h2>이 모델을 사용한 작업 기록</h2>
      {sourcedCases.map(record => <article key={record.slug}>
        <h3><Link href={branchCasePath(record.slug)}>{record.title}</Link></h3>
        <p>{record.work}</p><p>{record.result}</p>
      </article>)}
    </section> : relatedCase && <section className="handbook-category">
      <h2>{group.title} {editorial ? '작업 유형 참고' : '관련 작업 기록'}</h2>
      <Link className="handbook-card" href={branchCasePath(relatedCase.slug)}>
        <h3>{relatedCase.title}</h3>{!editorial && <p>{relatedCase.summary}</p>}
      </Link>
    </section>}
    {!!editorial?.faq?.length && <section className="handbook-category">
      <h2>{part.models[0] ?? part.title} 교체 전 자주 묻는 질문</h2>
      {editorial.faq.map(({ q, a }) => <article key={q}><h3>{q}</h3><p>{a}</p></article>)}
    </section>}
  </main></PublicShell>;
}
