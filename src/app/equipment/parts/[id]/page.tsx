import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { partGroups, partPath, partVariants, publicParts } from '@/content/parts';
import { branchCasePath, casesForPartGroup } from '@/content/branch-cases';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { pageMeta } from '@/lib/seo';
import '../../../handbook/handbook.css';

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => publicParts.map(part => ({ id: part.id }));

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const part = publicParts.find(item => item.id === id);
  return part ? pageMeta({
    title: `${part.title} 식별과 점검`,
    description: `${part.title}의 사진과 판매 목록 표기를 확인하세요. ${partGroups[part.category].role}`,
    path: partPath(id),
  }) : {};
}

export default async function CatalogPartPage({ params }: Props) {
  const { id } = await params;
  const part = publicParts.find(item => item.id === id);
  if (!part) notFound();
  const group = partGroups[part.category];
  const variants = partVariants(part);
  const cases = casesForPartGroup(part.category).slice(0, 2);
  const guide = handbookArticle(group.guide);
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[
      { name: '홈', path: '/' },
      { name: '장비 모델 확인', path: '/equipment/' },
      { name: part.title, path: partPath(id) },
    ]}/>
    <p className="handbook-eyebrow">{group.title}</p>
    <h1>{part.title}</h1>
    <p className="handbook-lead">{group.role}</p>
    <section className="handbook-topic">
      <h2>기존 부품과 대조할 정보</h2>
      <figure className="equipment-photo">
        {/* The same business publishes this product photo in its public Cafe24 catalog. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={part.photo} alt={`${part.title} 제이앤디몰 제품 사진`} width={520} height={364} referrerPolicy="no-referrer"/>
        <figcaption>제이앤디몰에 공개된 제품 사진</figcaption>
      </figure>
      <dl className="equipment-facts">
        <dt>제품 표기</dt><dd>{part.title}</dd>
        {part.brand && <><dt>브랜드</dt><dd>{part.brand}</dd></>}
        {part.models.length > 0 && <><dt>목록에 적힌 모델</dt><dd>{part.models.join(' · ')}</dd></>}
        {part.variants.length > 0 && <><dt>표기된 구성과 옵션</dt><dd>{part.variants.join(' · ')}</dd></>}
        <dt>공개 원자료</dt><dd><a href={part.source}>제이앤디몰에서 해당 제품 상세 보기</a> · 상품 번호 {id}</dd>
      </dl>
      <h2>교체 전에 구분할 항목</h2>
      <p>{group.compare}</p>
      {variants.length > 0 && <>
        <h3>같은 종류에서 대조할 다른 모델</h3>
        <ul className="handbook-checks">{variants.map(item => <li key={item.id}>
          <Link href={partPath(item.id)}>{item.title}</Link>
          {item.variants.length > 0 && <span> · {item.variants.join(' · ')}</span>}
        </li>)}</ul>
        <p className="handbook-note">비교 목록에는 규격이나 구성이 다른 제품도 포함됩니다. 실제 호환은 점검 시 확인합니다.</p>
      </>}
      <h2>점검을 요청할 때</h2>
      <p>{group.record}</p>
      <div className="handbook-links">
        {guide && <Link href={handbookPath(guide.slug)}>{guide.title}</Link>}
        <Link href={`/equipment/#parts-${part.category}`}>{group.title} 목록으로 돌아가기</Link>
        <Link href="/contact/#inquiry">점검 문의</Link>
      </div>
    </section>
    {cases.length > 0 && <section className="handbook-category">
      <h2>{group.title} 관련 작업 기록</h2>
      <div className="handbook-grid">{cases.map(record => <Link key={record.slug} className="handbook-card" href={branchCasePath(record.slug)}>
        <h3>{record.title}</h3><p>{record.summary}</p>
      </Link>)}</div>
    </section>}
  </main></PublicShell>;
}
