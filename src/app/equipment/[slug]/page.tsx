import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { adjacentEquipment, equipmentCategories, equipmentPath, equipmentRequestDetails, equipmentSource, publicEquipment } from '@/content/equipment';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { fieldArticleJsonLd, pageMeta } from '@/lib/seo';
import { answerSummary } from '@/lib/search-description';
import '../../handbook/handbook.css';

export const dynamicParams = false;
export function generateStaticParams() { return publicEquipment.map(item => ({ slug: item.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = publicEquipment.find(entry => entry.slug === slug);
  return item ? pageMeta({ title: item.title, description: item.summary,
    descriptionContext: [item.fact, item.decision, ...item.checklist], path: equipmentPath(slug) }) : {};
}

export default async function EquipmentDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = publicEquipment.find(entry => entry.slug === slug);
  if (!item) notFound();
  const group = equipmentCategories.find(entry => entry.id === item.category)!;
  const related = handbookArticle(item.related);
  const peers = adjacentEquipment(item);
  const [sourceTitle, sourceUrl] = equipmentSource(item.source);
  const lead = answerSummary(item.summary, item.fact, item.decision);
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '장비 모델 확인', path: '/equipment/' }, { name: item.model, path: equipmentPath(slug) }]}
      schema={{ name: item.title, description: item.summary, entities: [{ ...fieldArticleJsonLd({ path: equipmentPath(slug),
        headline: item.title, description: item.summary, section: group.title, mentions: [item.model] }), '@type': 'TechArticle' }] }} />
    <p className="handbook-eyebrow">{group.title}</p>
    <h1>{item.title}</h1>
    <p className="handbook-lead">{lead}</p>
    <section className="handbook-topic">
      <h2>제조사 자료에서 확인할 항목</h2>
      <dl className="equipment-facts">
        <dt>모델 표기</dt><dd>{item.model}</dd>
        <dt>제조사 확인 항목</dt><dd>{item.fact}</dd>
        {item.specs?.map(({ label, value }) => <div key={label} style={{ display: 'contents' }}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}
        <dt>원자료</dt><dd><a href={sourceUrl}>{sourceTitle}</a></dd>
      </dl>
      <h2>현장에서 구분할 상황</h2>
      <p>{item.decision}</p>
      {item.application && <>
        <h2>{item.application.question}</h2>
        {item.application.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </>}
      <h2>점검 요청에 전달할 자료</h2>
      <ul className="handbook-checks">{item.checklist.map(check => <li key={check}>{check}</li>)}</ul>
      <h2>{item.model} 점검과 교체를 맡길 때 무엇을 구분하나요?</h2>
      <dl className="equipment-facts">{equipmentRequestDetails(item).map(({ label, value }) => <div key={label} style={{ display: 'contents' }}>
        <dt>{label}</dt><dd>{value}</dd>
      </div>)}</dl>
      <p className="handbook-note">기존 장치와의 호환이나 교체 범위는 명판·설치 상태·제조사 자료를 함께 확인해 판단합니다. 외부에서 보이는 정보만 기록하고 전기 장치나 커버는 열지 마세요.</p>
    </section>
    <div className="handbook-links">
      {peers.map(peer => <Link key={peer.slug} href={equipmentPath(peer.slug)}>{peer.model} 식별과 현장 확인 기준</Link>)}
      {related && <Link href={handbookPath(related.slug)}>{related.title}</Link>}
      <Link href={group.service}>관련 작업 범위 보기</Link>
      <Link href={`/equipment/#${group.id}`}>{group.title} 목록</Link>
    </div>
  </main></PublicShell>;
}
