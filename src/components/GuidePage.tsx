import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import Diagnose from '@/components/home/Diagnose';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';
import { ALL_GUIDES, handbookSlugByGuide, type Guide } from '@/content/guides';
import { quoteComparison, sensorComparison } from '@/content/guide-comparisons';
import { SERVICES } from '@/content/services';
import { isPublicPath } from '@/lib/registry';
import { publicCases, smsPhone } from '@/lib/gate';
import { caseEvidenceForPage } from '@/content/branch-cases';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { faqJsonLd } from '@/seo/entity-jsonld';
import { guideEditorial } from '@/content/guide-editorial';
import { publicationDates } from '@/lib/lastmod';
import { fieldArticleJsonLd } from '@/lib/seo';
import PublicationLine from './PublicationLine';

export default function GuidePageView({ g, draft = false }: { g: Guide; draft?: boolean }) {
  const svcs = SERVICES.filter((s) => g.serviceIds.includes(s.id) && isPublicPath(s.path));
  const cases = publicCases().filter((c) => g.caseIds.includes(c.id));
  const fieldExamples = caseEvidenceForPage(g.path);
  const rel = ALL_GUIDES.filter((x) => g.relatedGuides.includes(x.id) && (isPublicPath(x.path) || draft));
  const svcOf = (id?: string) => (id ? SERVICES.find((s) => s.id === id && isPublicPath(s.path)) : undefined);
  const article = handbookArticle(handbookSlugByGuide[g.id]);
  const { lead, primary, faqs, notes, record } = guideEditorial(g);
  const dates = publicationDates(record);
  return (
    <PublicShell>
      {draft && <div className="draft-banner"><span>기술 검수 대기 초안 · 공개 전</span><span>{g.pageId}</span></div>}
      <main className="page-narrow guide">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '증상 가이드', path: '/guides/' }, { name: g.h1, path: g.path }]}
          schema={draft ? false : { description: lead, entities: [
            fieldArticleJsonLd({ path: g.path, headline: g.h1, description: lead, section: '자동문 증상 가이드', ...dates }),
            ...faqJsonLd([primary, ...faqs]),
          ] }} />
        <h1>{g.h1}</h1>
        <section aria-label="핵심 요약"><p className="a">{lead}</p></section>
        {!draft && <PublicationLine {...dates} />}
        <h2>{primary.q}</h2>
        <p className="a">{primary.a}</p>
        {g.id === 'g04' && <Diagnose compact smsPhone={smsPhone()} />}
        {g.id === 'g18' && <section>
          <h2>{quoteComparison.heading}</h2>
          <p>{quoteComparison.answer}</p>
          <div className="rd-table-wrap">
            <table className="rd-checks">
              <caption>{quoteComparison.caption}</caption>
              <thead><tr>{quoteComparison.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
              <tbody>
                {quoteComparison.rows.map(([label, ...values]) => <tr key={label}><th scope="row">{label}</th>{values.map((value, index) => <td key={quoteComparison.columns[index + 1]}>{value}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </section>}
        {g.id === 'g04' && <section>
          <h2>{sensorComparison.heading}</h2>
          <p>{sensorComparison.answer}</p>
          <dl className="causes">
            {sensorComparison.rows.map(({ label, value }) => <div key={label} className="cause">
              <dt className="t">{label}</dt><dd className="d">{value}</dd>
            </div>)}
          </dl>
        </section>}
        {notes.map(({ text, links }) => <p className="a" key={text}>{text}{' '}
          {links.map(({ href, label }, index) => <span key={href}>{index > 0 && ' · '}<Link href={href}>{label}</Link></span>)}
        </p>)}
        {g.detail && <section style={{ margin: '0 0 40px' }}><h2>자세히 알아보기</h2>{g.detail.paras.map((t, i) => <p key={i} className="a" style={{ marginBottom: 16 }}>{t}</p>)}</section>}
        <h2>{g.serviceIds[0] === 'install' ? '설치 조건과 선택 기준' : '확인할 항목'}</h2>
        <dl className="causes">
          {g.causes.map((c) => { const s = svcOf(c.svc); return <div key={c.t} className="cause"><dt className="t">{c.t}{s && <Link href={s.path}>{s.h1} →</Link>}</dt><dd className="d">{c.d}</dd></div>; })}
        </dl>
        <h2>확인 범위를 나눠서 보세요</h2>
        <div className="cols3">
          <div className="observe"><p className="h"><Icon name="eye" style={{ color: 'var(--ok)' }} />안전하게 볼 수 있는 것</p><ul>{g.observe.map((o) => <li key={o}>{o}</li>)}</ul></div>
          {g.stop.length > 0 && <div className="stop"><p className="h"><Icon name="octagon-alert" style={{ color: 'var(--err)' }} />여기서 멈추세요</p><ul>{g.stop.map((o) => <li key={o}>{o}</li>)}</ul></div>}
          <div className="pro"><p className="h"><Icon name="wrench" style={{ color: 'var(--blue-t)' }} />전문가가 하는 진단</p><ul>{g.pro.map((o) => <li key={o}>{o}</li>)}</ul></div>
        </div>
        {article && <section><h2>현장에서 준비할 자료</h2><div className="causes"><Link className="cause" href={handbookPath(article.slug)}><p className="t">{article.title} →</p><p className="d">{article.answer}</p></Link></div></section>}
        {fieldExamples.length > 0 && <section>
          <h2>이 조건과 비교할 현장 작업 기록</h2>
          <div className="causes">{fieldExamples.map(example => <Link key={example.href} href={example.href} className="cause">
            <p className="t">{example.title}</p><p className="d">{example.decision}</p>
          </Link>)}</div>
        </section>}
        {cases.length > 0 && (
          <>
            <h2>관련 시공사례</h2>
            <div className="case-list-sm">
              {cases.map((c) => (
                <Link key={c.id} href={`/cases/${c.id}/`} className="case-sm">
                  <span className="th"><img src={c.img} alt={`${c.place} ${c.title}`} loading="lazy" width={800} height={600} className="img-cover" /></span>
                  <span className="tx"><span className="k" style={{ display: 'block' }}>{c.place} · {c.svcT}</span><span className="t" style={{ display: 'block' }}>{c.title} — {c.sym}</span></span>
                  <Icon name="chevron-right" className="ch" />
                </Link>
              ))}
            </div>
          </>
        )}
        {svcs.length > 0 && (<><h2>관련 서비스</h2><div className="related">{svcs.map((s) => <Link key={s.id} href={s.path}>{s.h1}<Icon name="arrow-right" size={14} /></Link>)}</div></>)}
        {rel.length > 0 && (<><h2>관련 가이드</h2><div className="causes">{rel.map((x) => <Link key={x.id} href={x.path} className="cause" style={{ textDecoration: 'none', color: 'var(--ink)' }}><p className="t">{x.h1}<span style={{ fontSize: 'var(--fs-c)', color: 'var(--blue-t)' }}>가이드 보기 →</span></p><p className="d">{x.question} — {x.answer.slice(0, 120)}…</p></Link>)}</div></>)}
        {faqs.length > 0 && <section><h2>자주 묻는 질문</h2>{faqs.map(f => <article key={f.q} className="faq-item"><h3>{f.q}</h3><p>{f.a}</p></article>)}</section>}
        <div className="cta-box">
          <p className="q" style={{ padding: 0, background: 'none', fontSize: 'var(--fs-b)' }}>증상을 말씀해 주시면 원인을 먼저 짚어드려요</p>
          <TelLink className="btn btn-primary"><Icon name="phone" size={20} />전화 상담 <RollingPhone h={24} /></TelLink>
          <Link href="/contact/#inquiry" className="btn btn-g100">문의 남기기</Link>
        </div>
      </main>
    </PublicShell>
  );
}
