import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { equipmentCategories, equipmentPath, publicEquipment } from '@/content/equipment';
import { pageMeta } from '@/lib/seo';
import '../handbook/handbook.css';

export const metadata = pageMeta({
  title: '자동문 장비 모델 확인 | 제이앤디시스템',
  description: '자동문 센서·스위치·출입통제 장치의 명판을 제조사 자료와 대조하고 점검에 전달할 정보를 정리하세요.',
  path: '/equipment/',
});

export default function EquipmentIndex() {
  return <PublicShell><main className="page-narrow handbook">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '설치·관리 실무 안내', path: '/handbook/' }, { name: '장비 모델 확인', path: '/equipment/' }]} />
    <h1>자동문 장비 모델 확인</h1>
    <p className="handbook-lead">자동문에서 보이는 모델명으로 장비를 찾아보세요. 제조사 자료와 대조할 부분, 시설에서 남길 점검 자료가 정리되어 있습니다.</p>
    <nav className="handbook-topics" aria-label="장비 종류">{equipmentCategories.map(group => <a key={group.id} href={`#${group.id}`}>{group.title}</a>)}</nav>
    {equipmentCategories.map(group => <section key={group.id} id={group.id} className="handbook-category">
      <h2>{group.title}</h2>
      <div className="handbook-grid">{publicEquipment.filter(item => item.category === group.id).map(item => <Link key={item.slug} href={equipmentPath(item.slug)} className="handbook-card">
        <h3>{item.title}</h3><p>{item.summary}</p>
      </Link>)}</div>
    </section>)}
  </main></PublicShell>;
}
