import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { pageMeta } from '@/lib/seo';
import { FAQ } from '@/content/site-data';

export const metadata: Metadata = pageMeta({
  title: '자주 묻는 질문 | 자동문 고장 증상·비용·출장 지역 | 제이앤디시스템',
  description: '자동문이 열리지 않거나 소음이 날 때 확인할 원인과 수리 비용을 결정하는 항목을 정리했습니다. 서울·경기 출장 및 상담 시간, 다른 제조사 제품의 수리 문의, 자동문을 새로 설치한 뒤 적용되는 무상 A/S도 확인할 수 있습니다.',
  path: '/faq/',
});

export default function Faq() {
  const groups = (['고장·증상', '비용·출장', '서비스'] as const).map((cat) => ({ cat, items: FAQ.filter((f) => f.cat === cat) }));
  return (
    <PublicShell>
      <main className="page-narrow faqp">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '자주 묻는 질문', path: '/faq/' }]} />
        <h1>자주 묻는 질문</h1>
        <div className="groups">
          {groups.map((g) => (
            <section key={g.cat}>
              <h2>{g.cat}</h2>
              <div className="list">{g.items.map((f) => <article key={f.q} className="faq-item"><h3>{f.q}</h3><p>{f.a}</p></article>)}</div>
            </section>
          ))}
        </div>
        <p>센서·스위치·구동부의 작업 범위는 <Link href="/services/">자동문 설치·수리 서비스 안내</Link>에서 확인하세요.</p>
      </main>
    </PublicShell>
  );
}
