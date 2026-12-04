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
import { isPublicPath, recordByPath } from '@/lib/registry';
import { publicCases, smsPhone } from '@/lib/gate';
import { caseEvidenceForPage } from '@/content/branch-cases';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { faqJsonLd } from '@/seo/entity-jsonld';
import { answerSummary } from '@/lib/search-description';

export default function GuidePageView({ g, draft = false }: { g: Guide; draft?: boolean }) {
  const svcs = SERVICES.filter((s) => g.serviceIds.includes(s.id) && isPublicPath(s.path));
  const cases = publicCases().filter((c) => g.caseIds.includes(c.id));
  const fieldExamples = caseEvidenceForPage(g.path);
  const rel = ALL_GUIDES.filter((x) => g.relatedGuides.includes(x.id) && (isPublicPath(x.path) || draft));
  const svcOf = (id?: string) => (id ? SERVICES.find((s) => s.id === id && isPublicPath(s.path)) : undefined);
  const article = handbookArticle(handbookSlugByGuide[g.id]);
  const questions = g.detail?.faq || [];
  const answerLead = recordByPath(g.path)?.answerLead ?? answerSummary(g.answer, g.detail?.paras[0], g.causes[0]?.d);
  return (
    <PublicShell>
      {draft && <div className="draft-banner"><span>기술 검수 대기 초안 · 공개 전</span><span>{g.pageId}</span></div>}
      <main className="page-narrow guide">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '증상 가이드', path: '/guides/' }, { name: g.h1, path: g.path }]}
          schema={draft ? false : { description: answerLead ?? g.answer, entities: faqJsonLd([{ q: g.question, a: g.answer }, ...questions]) }} />
        <h1>{g.h1}</h1>
        <p className="a">{answerLead}</p>
        <h2>{g.question}</h2>
        {!answerLead.includes(g.answer) && <p className="a">{g.answer}</p>}
        {g.id === 'g04' && <Diagnose compact smsPhone={smsPhone()} />}
        {g.id === 'g18' && <section>
          <h2>{quoteComparison.heading}</h2>
          <div className="rd-table-wrap">
            <table className="rd-checks">
              <caption>{quoteComparison.caption}</caption>
              <thead><tr>{quoteComparison.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
              <tbody>
                {quoteComparison.rows.map(([label, install, replace]) => <tr key={label}><th scope="row">{label}</th><td>{install}</td><td>{replace}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="a">견적서 두 장의 합계가 다르면 철거·마감과 전원 공사, 유지할 장치가 같은 조건인지부터 보세요. <Link href="/cases/c7/">경기광주 상가 신규 설치</Link>와 <Link href="/cases/c6/">안양 상가 여닫이문 교체</Link>에서는 견적에 영향을 주는 기존 출입구 조건이 달랐습니다.</p>
        </section>}
        {g.id === 'g04' && <section>
          <h2>{sensorComparison.heading}</h2>
          <dl className="causes">
            {sensorComparison.rows.map(({ label, value }) => <div key={label} className="cause">
              <dt className="t">{label}</dt><dd className="d">{value}</dd>
            </div>)}
          </dl>
          <p className="a">사람이 지나가는 중 문이 닫히거나 문짝에 접촉했다면 통행을 관리하고 현장 점검을 요청하세요. <Link href="/cases/c2/">금천구 빌라 안전센서 렌즈 교체</Link>는 닫힘 중 재개방을 확인한 실제 수리 사례입니다.</p>
        </section>}
        {g.detail && <section style={{ margin: '0 0 40px' }}><h2>자세히 알아보기</h2>{g.detail.paras.map((t, i) => <p key={i} className="a" style={{ marginBottom: 16 }}>{t}</p>)}</section>}
        {g.id === 'g04' && <p className="a">현대 센서가 기울어 보인다면 <Link href="/equipment/parts/384/">상부센서 고정 가이드의 제품 표시</Link>와 현재 부착 상태를 대조해 주세요.</p>}
        {g.id === 'g12' && <p className="a">레일의 지지 상태에 이상이 있을 때는 <Link href="/equipment/parts/497/">태양 레일 고정 클립 브라켓</Link>처럼 고정 부속의 모델과 결합 상태도 담당자에게 확인받으세요.</p>}
        {g.id === 'g20' && <p className="a">인테리어 공사와 동시에 설치한다면 <Link href="/services/b2b/">목공·금속·시설팀의 자동문 시공 인계 기준</Link>으로 문틀 보강과 배선 담당을 먼저 구분하세요.</p>}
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
        {questions.length > 0 && <section><h2>자주 묻는 질문</h2>{questions.map(f => <article key={f.q} className="faq-item"><h3>{f.q}</h3><p>{f.a}</p></article>)}</section>}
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
        <div className="cta-box">
          <p className="q" style={{ padding: 0, background: 'none', fontSize: 'var(--fs-b)' }}>증상을 말씀해 주시면 원인을 먼저 짚어드려요</p>
          <TelLink className="btn btn-primary"><Icon name="phone" size={20} />전화 상담 <RollingPhone h={24} /></TelLink>
          <Link href="/contact/#inquiry" className="btn btn-g100">문의 남기기</Link>
        </div>
        {g.id === 'g01' && <p className="a">접수 사진을 준비할 때는 얼굴과 출입 정보를 가려 주세요. 문의 자료의 보관·파기 기준은 <Link href="/privacy/">개인정보처리방침</Link>에서 확인할 수 있습니다.</p>}
        {g.id === 'g03' && <p className="a">반복 개폐가 시작되는 위치를 기록했다면 <Link href="/#diagnose">고장 원인 판별기</Link>의 증상 선택으로 상담할 내용을 정리할 수 있습니다.</p>}
      </main>
    </PublicShell>
  );
}
