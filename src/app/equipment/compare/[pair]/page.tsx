import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { comparisons, comparisonPath, comparisonSummary, catalogFeatures, productLabel, comparisonChecks, type Comparison } from '@/content/catalog-comparisons';
import { partPath, partGroups } from '@/content/parts';
import fieldNotes from '@/content/comparison-editorial.json';
import editorial from '@/content/part-editorial.json';
import { pageMeta, fieldArticleJsonLd } from '@/lib/seo';
import { catalogOptionReason, comparisonDecision, listingCheck, partChecklist } from '@/content/catalog-intake';
import { comparePublishedFacts, documentedAlternatives, listingIntake, partDecision, usesComparisonEvidence } from '@/content/catalog-evidence';
import { handbookArticle, handbookPath } from '@/content/handbook';
import '../../../handbook/handbook.css';

const notes: Record<string, { decision?: string; specs?: {label: string; value: string; source: string}[]; references?: {id: string; reason: string}[] } | undefined> = editorial;
const comparisonNotes: Record<string, {question: string; answer: string; check: string} | undefined> = fieldNotes;
type Props = { params: Promise<{pair: string}> };
const bySlug = new Map(comparisons.map(item => [item.slug, item]));
function comparisonTitle(item: Comparison, question?: string) {
  const parts = [item.left, item.right];
  const title = question ?? parts.map(productLabel).join(' · ') + ' 부품 비교';
  if (title.length >= 25 && title.length <= 42) return title;
  const suffix = ` 비교 | 상품 ${item.slug.replace('-', '·')}`;
  const models = parts.map(part => part.models[0] || part.brand).filter(Boolean);
  const modelTitle = [...new Set(models)].join('·');
  const group = partGroups[item.left.category].title;
  const labels = [modelTitle, models[0], group].filter(Boolean);
  return [...labels, ...labels.map(label => '자동문 ' + label)]
    .map(label => label + suffix).find(label => label.length >= 25 && label.length <= 42) ?? `자동문 교체 부품 사양${suffix}`;
}
export const dynamicParams = false;
export const generateStaticParams = () => comparisons.map(({slug}) => ({pair: slug}));

export async function generateMetadata({params}: Props) {
  const item = bySlug.get((await params).pair);
  if (!item) return {};
  const note = comparisonNotes[item.slug];
  return pageMeta({title: comparisonTitle(item, note?.question), description: note?.answer ?? comparisonSummary(item), descriptionContext: note ? [note.check, ...comparisonChecks(item)] : comparisonChecks(item), path: comparisonPath(item.slug), article: true});
}

export default async function ComparisonPage({params}: Props) {
  const item = bySlug.get((await params).pair);
  if (!item) notFound();
  const parts = [item.left, item.right];
  const title = parts.map(p => p.title).join(' · ') + ' 비교';
  const path = comparisonPath(item.slug);
  const note = comparisonNotes[item.slug];
  const headline = note?.question ?? title;
  const description = note?.answer ?? comparisonSummary(item);
  const reasons = parts.map((part, i) => notes[part.id]?.references?.find(ref => ref.id === parts[1-i].id)?.reason).filter(Boolean);
  const facts = comparePublishedFacts(item.left, item.right);
  const purchase = parts.map(partDecision);
  const useEvidence = usesComparisonEvidence(item.slug);
  const decision = comparisonDecision(item);
  const checks = [...new Set(parts.map(listingCheck))];
  const handoff = item.left.category !== item.right.category ? partChecklist(item.left.category).at(-1) : undefined;
  const guides = [...new Set(parts.map(part => partGroups[part.category].guide))]
    .flatMap(slug => handbookArticle(slug) ?? []);
  const rows = [
    ['부품 종류', ...parts.map(p => partGroups[p.category].title)],
    ['모델 표기', ...parts.map(p => p.models.join(' · ') || p.title)],
    ['구성·형식', ...parts.map(p => catalogFeatures(p).join(' · ') || '상세 모델 확인 필요')],
    ...facts.specs.map(({label, left, right}) => [label, left?.value ?? '공개 자료 미확인', right?.value ?? '공개 자료 미확인'])
  ];
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{name:'홈',path:'/'},{name:'자동문 장비',path:'/equipment/'},{name:headline,path}]} schema={{description,entities:[fieldArticleJsonLd({path,headline,description,section:'부품 비교',mentions:parts.map(p=>p.title)})]}}/>
    <h1>{headline}</h1><section aria-label="핵심 요약"><p className="handbook-lead">{description}</p></section>
    <h2>상품 사양은 어떻게 다른가요?</h2>
    <div style={{overflowX:'auto'}}><table><caption>공개 상품 정보 비교</caption><thead><tr><th scope="col">항목</th>{parts.map(p=><th scope="col" key={p.id}>{p.title}</th>)}</tr></thead>
    <tbody>{rows.map(([label,a,b])=><tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
    <h2>교체 범위를 정할 때 무엇을 확인하나요?</h2>
    {!useEvidence && <><p>{decision.summary}</p>{decision.differences && <p>{decision.differences}</p>}</>}
    {note ? <p>{note.check}</p> : <ul>{comparisonChecks(item).map(check=><li key={check}>{check}</li>)}</ul>}
    {reasons.map(reason=><p key={reason}>{reason}</p>)}
    {useEvidence ? <>
      {facts.shared.length > 0 && <p>{facts.shared.join('·')} 이름이 두 목록에 함께 등장합니다. 기존 장치에서 그 이름이 적힌 위치를 확인하고 위 표에서 각 상품의 공급 범위를 따로 살펴보세요.</p>}
      {facts.commonOptions.length > 0 && <p>공통 판매 표기는 {facts.commonOptions.join('·')}입니다. {facts.leftOnly.length > 0 && <>상품 {item.left.id}번의 별도 표기는 {facts.leftOnly.join('·')}입니다. </>}{facts.rightOnly.length > 0 && <>상품 {item.right.id}번에는 {facts.rightOnly.join('·')} 표기가 따로 나옵니다.</>}</p>}
    </> : <><h2>발주 전 현재 장치에서 확인할 항목은 무엇인가요?</h2><p>{decision.unknowns}</p>{handoff && <p>{handoff[1]}</p>}</>}
    {parts.map((p, index)=><section key={p.id}><h3><Link href={partPath(p.id)}>{p.title}</Link></h3>
      {useEvidence ? (purchase[index].tags[0] && (!index || purchase[0].tags[0] !== purchase[1].tags[0]) && <p>{purchase[index].tags[0]}</p>) : <>
        <p>{catalogOptionReason(p, parts[1 - index])}</p>
        {(index === 0 || checks.length > 1) && <p>{listingCheck(p)}</p>}
        {!note && notes[p.id]?.decision && <p>{notes[p.id]?.decision}</p>}
      </>}
      <a href={p.source}>제이앤디몰 상품 {p.id}번의 구성과 사진</a>
      {Array.from(new Set((notes[p.id]?.specs ?? []).map(s=>s.source))).filter(s=>s!==p.source).map(source=><p key={source}><a href={source}>제품 사양 출처 확인</a></p>)}
      {useEvidence && (index ? facts.right.links : facts.left.links).slice(0, 2).map(({item, shared, role}) =>
        <p key={item.id}>{shared} 표기의 {role} 판매 자료 · <Link href={partPath(item.id)}>{item.title}</Link></p>)}
      {useEvidence && documentedAlternatives(p, parts[1 - index]).filter(({item}) => !(index ? facts.right.links : facts.left.links).some(row => row.item.id === item.id))
        .slice(0, 1).map(({item, basis, distinct}) => <p key={item.id}>{basis} · <Link href={partPath(item.id)}>{item.title}</Link>{distinct.length > 0 && ` · ${distinct.join('·')}`}</p>)}
    </section>)}
    {useEvidence ? <><h2>기존 장치에서 각각 대조할 항목</h2>
    <dl className="equipment-facts">{parts.flatMap(part => listingIntake(part).slice(0, 1).map(([label, value]) =>
      <div key={part.id} style={{ display: 'contents' }}><dt>{label}</dt><dd>{value}</dd></div>))}</dl>
    <p>{item.left.category !== item.right.category ? purchase[1].accept : purchase[0].isolate}</p>
    <div className="handbook-links">{guides.map(guide => <Link href={handbookPath(guide.slug)} key={guide.slug}>{guide.title}</Link>)}</div>
    </> : <p>목록에 없는 수치나 교차 호환 여부는 기존 장치 명판과 제조사 자료로 확인하세요.</p>}
  </main></PublicShell>;
}
