import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { equipmentCategories, equipmentPath, publicEquipment } from '@/content/equipment';
import { partGroups, partPath, publicParts } from '@/content/parts';
import { comparisons, comparisonPath } from '@/content/catalog-comparisons';
import comparisonEditorial from '@/content/comparison-editorial.json';
import { casesForPartGroup, branchCasePath } from '@/content/branch-cases';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { pageMeta } from '@/lib/seo';
import '../handbook/handbook.css';

export const metadata = pageMeta({
  title: '자동문 장비 모델·부품 식별 안내 | 제이앤디시스템',
  description: '자동문 센서·스위치·출입통제 장치, 컨트롤러와 구동부를 이름으로 찾아 제조사 자료와 제이앤디몰 사진을 대조하세요. 같은 제품군에 단품·세트가 함께 있다면 모델 페이지의 표기와 점검 요청에 필요한 정보를 확인할 수 있습니다.',
  path: '/equipment/',
});

const comparisonNotes: Record<string, { question: string } | undefined> = comparisonEditorial;

const comparisonsByGroup = new Map<string, { slug: string; question: string }[]>();
for (const { slug, left } of comparisons) {
  const note = comparisonNotes[slug];
  if (!note) continue;
  const group = comparisonsByGroup.get(left.category) ?? [];
  group.push({ slug, question: note.question });
  comparisonsByGroup.set(left.category, group);
}

export default function EquipmentIndex() {
  const groups = Object.entries(partGroups).filter(([id]) => publicParts.some(part => part.category === id));
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '설치·관리 실무 안내', path: '/handbook/' }, { name: '장비 모델 확인', path: '/equipment/' }]} />
    <h1>자동문 장비 모델 확인</h1>
    <p className="handbook-lead">자동문에서 보이는 모델명으로 장비를 찾아보세요. 제조사 자료와 대조할 부분, 시설에서 남길 점검 자료가 정리되어 있습니다.</p>
    <nav className="handbook-topics" aria-label="장비 종류">{equipmentCategories.map(group => <a key={group.id} href={`#${group.id}`}>{group.title}</a>)}<a href="#parts">부품 사진과 모델</a>{comparisonsByGroup.size > 0 && <a href="#part-comparisons">부품 비교</a>}</nav>
    {equipmentCategories.map(group => <section key={group.id} id={group.id} className="handbook-category">
      <h2>{group.title}</h2>
      <div className="handbook-grid">{publicEquipment.filter(item => item.category === group.id).map(item => <Link key={item.slug} href={equipmentPath(item.slug)} className="handbook-card">
        <h3>{item.title}</h3><p>{item.summary}</p>
      </Link>)}</div>
    </section>)}
    {comparisonsByGroup.size > 0 && <section className="handbook-category" id="part-comparisons">
      <h2>교체할 부품과 세트 비교</h2>
      <p>기존 장치의 모델명을 확인하고, 교체에 필요한 렌즈·케이블·수신기와 세트 구성을 대조하세요.</p>
      {[...comparisonsByGroup].map(([id, entries]) => <details key={id} className="handbook-example">
        <summary>{partGroups[id].title} 비교</summary>
        <ul className="handbook-checks">{entries.map(({ slug, question }) =>
          <li key={slug}><Link href={comparisonPath(slug)}>{question}</Link></li>)}</ul>
      </details>)}
    </section>}
    <section className="handbook-category" id="parts">
      <h2>부품 사진과 모델 확인</h2>
      <p>기존 부품의 모델명과 모양을 대조해 보세요. 사진과 표기는 제이앤디몰의 공개 제품 상세에서 확인했습니다.</p>
      <nav className="handbook-topics" aria-label="부품 종류">{groups.map(([id, group]) =>
        <a key={id} href={`#parts-${id}`}>{group.title}</a>)}</nav>
      {groups.map(([id, group]) => {
        const guide = handbookArticle(group.guide);
        const relatedCase = casesForPartGroup(id)[0];
        return <section key={id} id={`parts-${id}`} className="handbook-category">
          <h3>{group.title}</h3>
          <p>{group.role}</p>
          <details>
            <summary>교체 전에 확인할 항목</summary>
            <p>{group.compare}</p>
            <p>{group.record}</p>
            <div className="handbook-links">
              {guide && <Link href={handbookPath(guide.slug)}>{guide.title}</Link>}
              {relatedCase && <Link href={branchCasePath(relatedCase.slug)}>{relatedCase.title}</Link>}
            </div>
          </details>
          <ul className="equipment-list">{publicParts.filter(part => part.category === id).map(part =>
            <li key={part.id}><Link href={partPath(part.id)}>{part.title}</Link></li>)}</ul>
        </section>;
      })}
    </section>
  </main></PublicShell>;
}
