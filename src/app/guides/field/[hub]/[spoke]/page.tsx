import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import PublicationLine from '@/components/PublicationLine';
import { topicByPath } from '@/content/field-topics';
import { topicGuidePath, topicHubPath } from '@/lib/seo-quality-gate';
import { fieldArticleJsonLd, pageMeta } from '@/lib/seo';
import { faqJsonLd } from '@/seo/entity-jsonld';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ hub: string; spoke: string }> };
const lookup = cache(topicByPath);

export async function generateMetadata({ params }: Props) {
  const { hub, spoke } = await params;
  const result = lookup(hub, spoke);
  if (!result) return {};
  const path = topicGuidePath(hub, spoke);
  if (result.status === 'review') {
    return { ...pageMeta({ title: '가이드 검토 중', description: '증상별 공개 가이드를 확인해 주세요.', path, noindex: true }), robots: { index: false, follow: true } };
  }
  const { guide } = result;
  return pageMeta({ title: guide.title, description: guide.summary, path, article: true,
    dates: { publishedAt: guide.publishedAt!, modifiedAt: guide.updatedAt } });
}

export default async function TopicGuidePage({ params }: Props) {
  const { hub, spoke } = await params;
  const result = lookup(hub, spoke);
  if (!result) notFound();
  if (result.status === 'review') {
    return <PublicShell><main className="page-narrow">
      <h1>가이드 검토 중</h1>
      <p><Link href="/guides/">현재 공개된 자동문 점검 가이드</Link></p>
    </main></PublicShell>;
  }
  const { parent, guide, related } = result;
  const path = topicGuidePath(hub, spoke);
  const publishedAt = guide.publishedAt!;
  const modifiedAt = Date.parse(guide.updatedAt) >= Date.parse(publishedAt) ? guide.updatedAt : undefined;
  return <PublicShell><main className="page-narrow guide">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '증상 가이드', path: '/guides/' },
      { name: parent.title, path: topicHubPath(hub) }, { name: guide.title, path }]}
      schema={{ description: guide.summary, entities: [
        fieldArticleJsonLd({ path, headline: guide.title, description: guide.summary, section: parent.title, publishedAt, modifiedAt }),
        ...faqJsonLd(guide.faqs),
      ] }}/>
    <h1>{guide.title}</h1>
    <section aria-label="핵심 요약"><p className="a">{guide.summary}</p></section>
    <PublicationLine publishedAt={publishedAt} modifiedAt={modifiedAt}/>
    <h2>{guide.question}</h2>
    <p className="a">{guide.answer}</p>
    <div className="rd-table-wrap"><table className="rd-checks">
      <caption>{guide.comparison.caption}</caption>
      <thead><tr>{guide.comparison.columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{guide.comparison.rows.map(row => <tr key={row.condition}>
        <th scope="row">{row.condition}</th>
        <td>{row.decision} <a href={`#evidence-${row.source + 1}`}>{guide.evidence[row.source].title}</a></td>
      </tr>)}</tbody>
    </table></div>
    <fieldset><legend>현장 상담 준비</legend>
      <ul>{guide.checklist.map(item => <li key={item}><label><input type="checkbox"/> {item}</label></li>)}</ul>
    </fieldset>
    <section><h2>이 판단의 근거가 된 현장 기록</h2>
      {guide.evidence.map(({ title, path, observation }, index) => <div key={path} id={`evidence-${index + 1}`}>
        <h3><Link href={path}>{title}</Link></h3><p>{observation}</p>
      </div>)}
    </section>
    {related.length > 0 && <nav data-related-content aria-label="연관 현장 가이드">
      <h2>다른 출입구 조건도 확인하세요</h2>
      <ul>{related.map(item => <li key={item.slug}><Link href={topicGuidePath(hub, item.slug)} prefetch={false}>{item.title}</Link></li>)}</ul>
    </nav>}
    <section><h2>자주 묻는 질문</h2>{guide.faqs.map(({ q, a }) => <article className="faq-item" key={q}><h3>{q}</h3><p>{a}</p></article>)}</section>
  </main></PublicShell>;
}
