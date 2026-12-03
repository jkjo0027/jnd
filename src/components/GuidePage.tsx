import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import Diagnose from '@/components/home/Diagnose';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';
import { ALL_GUIDES, handbookSlugByGuide, type Guide } from '@/content/guides';
import { SERVICES } from '@/content/services';
import { isPublicPath, recordByPath } from '@/lib/registry';
import { publicCases, smsPhone } from '@/lib/gate';
import { branchCaseEvidence } from '@/content/branch-cases';
import { handbookArticle, handbookPath } from '@/content/handbook';
import { faqJsonLd } from '@/seo/entity-jsonld';
import { answerSummary } from '@/lib/search-description';

export default function GuidePageView({ g, draft = false }: { g: Guide; draft?: boolean }) {
  const svcs = SERVICES.filter((s) => g.serviceIds.includes(s.id) && isPublicPath(s.path));
  const cases = publicCases().filter((c) => g.caseIds.includes(c.id));
  const fieldExamples = branchCaseEvidence(g.path);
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
          <h2>자동문 설치 견적에서 어떤 항목을 비교하나요?</h2>
          <div className="rd-table-wrap">
            <table className="rd-checks">
              <caption>신규 설치와 기존 문 교체의 견적 항목</caption>
              <thead><tr><th scope="col">비교 항목</th><th scope="col">빈 출입구에 신규 설치</th><th scope="col">기존 문을 자동문으로 교체</th></tr></thead>
              <tbody>
                <tr><th scope="row">문짝과 프레임</th><td>완성된 바닥 기준 통과 폭과 문짝 이동 공간을 재고 제작 사양을 정합니다.</td><td>기존 유리와 프레임의 재사용 가능 여부를 확인한 뒤 제작 범위를 정합니다.</td></tr>
                <tr><th scope="row">철거와 마감</th><td>새 프레임 고정과 전원 인입을 누가 맡는지 확인합니다.</td><td>힌지 탈거, 바닥 매립자리 복구, 폐자재 반출의 포함 여부를 살핍니다.</td></tr>
                <tr><th scope="row">출입과 안전</th><td>안전 감지와 개폐 시험, 안팎 입력 방법을 견적에서 확인합니다.</td><td>기존 번호키·스위치를 유지할 수 있는지와 안전 장치의 상태를 각각 확인합니다.</td></tr>
              </tbody>
            </table>
          </div>
          <p className="a">견적서 두 장의 합계가 다르면 철거·마감과 전원 공사, 유지할 장치가 같은 조건인지부터 보세요. <Link href="/cases/c7/">경기광주 상가 신규 설치</Link>와 <Link href="/cases/c6/">안양 상가 여닫이문 교체</Link>에서는 견적에 영향을 주는 기존 출입구 조건이 달랐습니다.</p>
        </section>}
        {g.id === 'g04' && <section>
          <h2>자동문 센서와 버튼 중 어디에 문제가 있을까요?</h2>
          <dl className="causes">
            <div className="cause">
              <dt className="t">버튼으로는 열리는데 사람이 접근하면 열리지 않음</dt>
              <dd className="d">어느 방향에서 접근했는지와 다른 입력은 정상인지 기록해 열림 감지 쪽부터 확인합니다.</dd>
            </div>
            <div className="cause">
              <dt className="t">닫히다가 특정 위치에서 다시 열림</dt>
              <dd className="d">바닥 장애물, 안전 감지, 문짝이 걸리는 위치를 나눠 확인합니다.</dd>
            </div>
            <div className="cause">
              <dt className="t">버튼과 센서 모두 반응하지 않음</dt>
              <dd className="d">센서 단품 교체를 결정하기 전에 전원 상태와 제어기 입력, 구동 상태를 기사에게 함께 점검받습니다.</dd>
            </div>
          </dl>
          <p className="a">사람이 지나가는 중 문이 닫히거나 문짝에 접촉했다면 통행을 관리하고 현장 점검을 요청하세요. <Link href="/cases/c2/">금천구 빌라 안전센서 렌즈 교체</Link>는 닫힘 중 재개방을 확인한 실제 수리 사례입니다.</p>
        </section>}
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
        {questions.length > 0 && <section><h2>자주 묻는 질문</h2>{questions.map(f => <article key={f.q} className="faq-item"><h3>{f.q}</h3><p>{f.a}</p></article>)}</section>}
        {fieldExamples.length > 0 && <section>
          <h2>한쪽 버튼과 양쪽 버튼이 안 될 때의 수리 사례</h2>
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
      </main>
    </PublicShell>
  );
}
