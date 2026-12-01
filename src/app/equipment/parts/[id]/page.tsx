import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { partGroups, partPath, partVariants, publicParts } from '@/content/parts';
import { partComparisons } from '@/content/part-comparisons';
import { branchCasePath, casesForPartGroup } from '@/content/branch-cases';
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
    description: partComparisons[id]?.check ?? `${part.title}의 사진과 판매 목록 표기를 확인하세요. ${partGroups[part.category].role}`,
    path: partPath(id),
    image: { src: part.photo, alt: `${part.title} 제이앤디몰 제품 사진`, width: 1024, height: 1024 },
  }) : {};
}

export default async function CatalogPartPage({ params }: Props) {
  const { id } = await params;
  const part = publicParts.find(item => item.id === id);
  if (!part) notFound();
  const group = partGroups[part.category];
  const comparison = partComparisons[id];
  const variants = comparison?.alternatives.length
    ? comparison.alternatives.flatMap(peer => publicParts.filter(item => item.id === peer))
    : partVariants(part).slice(0, 2);
  const brand = part.brand;
  const relatedCase = brand
    ? casesForPartGroup(part.category).find(record => record.equipment.includes(brand))
    : undefined;
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[
      { name: '홈', path: '/' },
      { name: '장비 모델 확인', path: '/equipment/' },
      { name: part.title, path: partPath(id) },
    ]}/>
    <p className="handbook-eyebrow">{group.title}</p>
    <h1>{part.title}</h1>
    {comparison && <p className="handbook-lead">{comparison.check}</p>}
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
      {variants.length > 0 && <>
        <h2>함께 대조할 부품</h2>
        <ul className="handbook-checks">{variants.map(item => <li key={item.id}>
          <Link href={partPath(item.id)}>{item.title}</Link>
        </li>)}</ul>
      </>}
      <div className="handbook-links">
        <Link href={`/equipment/#parts-${part.category}`}>{group.title} 선택 기준과 목록</Link>
        <Link href="/contact/#inquiry">점검 문의</Link>
      </div>
    </section>
    {relatedCase && <section className="handbook-category">
      <h2>{group.title} 관련 작업 기록</h2>
      <Link className="handbook-card" href={branchCasePath(relatedCase.slug)}>
        <h3>{relatedCase.title}</h3><p>{relatedCase.summary}</p>
      </Link>
    </section>}
  </main></PublicShell>;
}
