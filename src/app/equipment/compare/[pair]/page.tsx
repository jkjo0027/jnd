import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { comparisons, comparisonPath, comparisonSummary, catalogFeatures, productLabel, comparisonChecks } from '@/content/catalog-comparisons';
import { partPath, partGroups } from '@/content/parts';
import fieldNotes from '@/content/comparison-editorial.json';
import editorial from '@/content/part-editorial.json';
import { pageMeta, fieldArticleJsonLd } from '@/lib/seo';
import '../../../handbook/handbook.css';

const notes: Record<string, { decision?: string; specs?: {label: string; value: string; source: string}[]; references?: {id: string; reason: string}[] } | undefined> = editorial;
const comparisonNotes: Record<string, {question: string; answer: string; check: string} | undefined> = fieldNotes;
type Props = { params: Promise<{pair: string}> };
const bySlug = new Map(comparisons.map(item => [item.slug, item]));
export const dynamicParams = false;
export const generateStaticParams = () => comparisons.map(({slug}) => ({pair: slug}));

export async function generateMetadata({params}: Props) {
  const item = bySlug.get((await params).pair);
  if (!item) return {};
  const note = comparisonNotes[item.slug];
  return pageMeta({title: note?.question ?? [productLabel(item.left), productLabel(item.right)].join(" · ") + " 부품 비교", description: note?.answer ?? comparisonSummary(item), descriptionContext: note ? [note.check] : comparisonChecks(item), path: comparisonPath(item.slug), article: true});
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
  const rows = [
    ['부품 종류', ...parts.map(p => partGroups[p.category].title)],
    ['모델 표기', ...parts.map(p => p.models.join(' · ') || p.title)],
    ['구성·형식', ...parts.map(p => catalogFeatures(p).join(' · ') || '상세 모델 확인 필요')],
    ...[...new Set(parts.flatMap(p => notes[p.id]?.specs?.map(s => s.label) ?? []))].map(label =>
      [label, ...parts.map(p => notes[p.id]?.specs?.find(s => s.label === label)?.value ?? '공개 자료 미확인')])
  ];
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{name:'홈',path:'/'},{name:'자동문 장비',path:'/equipment/'},{name:headline,path}]} schema={{description,entities:[fieldArticleJsonLd({path,headline,description,section:'부품 비교',mentions:parts.map(p=>p.title)})]}}/>
    <h1>{headline}</h1><section aria-label="핵심 요약"><p className="handbook-lead">{description}</p></section>
    <h2>상품 사양은 어떻게 다른가요?</h2>
    <div style={{overflowX:'auto'}}><table><caption>공개 상품 정보 비교</caption><thead><tr><th scope="col">항목</th>{parts.map(p=><th scope="col" key={p.id}>{p.title}</th>)}</tr></thead>
    <tbody>{rows.map(([label,a,b])=><tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
    <h2>교체 범위를 정할 때 무엇을 확인하나요?</h2>
    {note ? <p>{note.check}</p> : <ul>{comparisonChecks(item).map(check=><li key={check}>{check}</li>)}</ul>}
    {reasons.map(reason=><p key={reason}>{reason}</p>)}
    {parts.map(p=><section key={p.id}><h3><Link href={partPath(p.id)}>{p.title}</Link></h3>
      {!note && notes[p.id]?.decision && <p>{notes[p.id]?.decision}</p>}
      <a href={p.source}>제이앤디몰 상품 {p.id}번의 구성과 사진</a>
      {Array.from(new Set((notes[p.id]?.specs ?? []).map(s=>s.source))).filter(s=>s!==p.source).map(source=><p key={source}><a href={source}>제품 사양 출처 확인</a></p>)}
    </section>)}
    <p>목록에 없는 수치나 교차 호환 여부는 기존 장치 명판과 제조사 자료로 확인하세요.</p>
  </main></PublicShell>;
}
