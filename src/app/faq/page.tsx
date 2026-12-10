import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { pageMeta } from '@/lib/seo';
import { quoteComparison } from '@/content/guide-comparisons';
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
              <div className="list">{g.items.map((f) => (
                <article key={f.q} className="faq-item">
                  <h3>{f.q}</h3>
                  <p>{f.a}</p>
                  {f.repairCase && <p>{f.repairCase.observation}{' '}
                    <Link href={f.repairCase.path}><u>{f.repairCase.label} 사례 보기</u></Link>
                  </p>}
                  {f.compareCosts && <>
                    <p>부품 수리 견적은 교체할 부품명과 수량, 출장·작업비, 기존 장치를 어디까지 유지하는지 확인하세요. 문 전체를 바꾸자는 제안을 받았다면 아래 표로 철거와 마감까지 포함됐는지 대조해 보세요.</p>
                    <div className="rd-table-wrap">
                      <table className="rd-checks">
                        <caption>{quoteComparison.caption}</caption>
                        <thead><tr>{quoteComparison.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
                        <tbody>{quoteComparison.rows.map(([item, ...values]) => (
                          <tr key={item}><th scope="row">{item}</th>{values.map((value, index) => <td key={quoteComparison.columns[index + 1]}>{value}</td>)}</tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <p><Link href="/guides/g18/"><u>자동문 설치·교체 견적과 실측 준비 안내</u></Link></p>
                  </>}
                </article>
              ))}</div>
            </section>
          ))}
        </div>
        <p>센서·스위치·구동부의 작업 범위는 <Link href="/services/">자동문 설치·수리 서비스 안내</Link>에서 확인하세요.</p>
      </main>
    </PublicShell>
  );
}
