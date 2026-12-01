import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { equipmentCategories, equipmentPath, equipmentSource, publicEquipment } from '@/content/equipment';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { fieldArticleJsonLd, pageMeta } from '@/lib/seo';
import '../../handbook/handbook.css';

export const dynamicParams = false;
export function generateStaticParams() { return publicEquipment.map(item => ({ slug: item.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = publicEquipment.find(entry => entry.slug === slug);
  return item ? pageMeta({ title: item.title, description: item.summary, path: equipmentPath(slug) }) : {};
}

export default async function EquipmentDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = publicEquipment.find(entry => entry.slug === slug);
  if (!item) notFound();
  const group = equipmentCategories.find(entry => entry.id === item.category)!;
  const related = handbookArticle(item.related);
  const [sourceTitle, sourceUrl] = equipmentSource(item.source);
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '장비 모델 확인', path: '/equipment/' }, { name: item.model, path: equipmentPath(slug) }]}
      schema={{ name: item.title, description: item.summary, entities: [{ ...fieldArticleJsonLd({ path: equipmentPath(slug),
        headline: item.title, description: item.summary, section: group.title, mentions: [item.model] }), '@type': 'TechArticle' }] }} />
    <p className="handbook-eyebrow">{group.title}</p>
    <h1>{item.title}</h1>
    <p className="handbook-lead">{item.summary}</p>
    <section className="handbook-topic">
      <h2>제조사 자료에서 확인할 항목</h2>
      <p>{item.fact}</p>
      <p><a href={sourceUrl}>{sourceTitle}</a></p>
      <h2>현장에서 구분할 상황</h2>
      <p>{item.decision}</p>
      <h2>점검 요청에 전달할 자료</h2>
      <ul className="handbook-checks">{item.checklist.map(check => <li key={check}>{check}</li>)}</ul>
      <p className="handbook-note">기존 장치와의 호환이나 교체 범위는 명판·설치 상태·제조사 자료를 함께 확인해 판단합니다. 외부에서 보이는 정보만 기록하고 전기 장치나 커버는 열지 마세요.</p>
    </section>
    <div className="handbook-links">
      {related && <Link href={handbookPath(related.slug)}>{related.title}</Link>}
      <Link href={group.service}>관련 작업 범위 보기</Link>
      <Link href={`/equipment/#${group.id}`}>{group.title} 목록</Link>
    </div>
  </main></PublicShell>;
}
