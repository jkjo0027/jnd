import Link from 'next/link';
import Breadcrumb from './Breadcrumb';
import PublicShell from './PublicShell';
import LocalQuestions, { localFaqEntity, type LocalQuestion } from './LocalQuestions';
import { CaseCardRow } from './CaseCards';
import { caseDirectory, selectRegionalCases } from '@/lib/server/case-directory';
import { regionalServiceEvidence } from '@/content/regional-service-evidence';
import { abs, INFO } from '@/lib/site';
import { ORGANIZATION_ID } from '@/seo/entity-jsonld';
import type { BreadcrumbItem } from '@/seo/entity-jsonld';

export type AreaLink = { name: string; href: string };
type AreaGroup = { name: string; links: AreaLink[] };

export function consultationQuestions(name: string, repair?: LocalQuestion, address?: string): LocalQuestion[] {
  return [
    { question: `${name} 자동문 수리 출장이 가능한가요?`, answer: address || `${name}에서 자동문 수리·설치를 상담합니다. 현장 위치와 증상, 방문 가능 시간을 알려주시면 일정을 안내합니다.` },
    repair ?? { question: `${name}에서 자동문이 고장 났을 때 어떻게 상담하나요?`, answer: '문이 안 열리거나 닫힐 때 다시 열리는 등 실제 증상을 알려 주세요. 출입구 전체 사진과 기존 장치의 모델명을 보내 주시면 점검 범위를 안내합니다.' },
    { question: '출장비와 설치·수리 비용은 어떻게 확인하나요?', answer: `출장비는 ${INFO.fee}입니다. 현장 위치와 자동문 종류, 필요한 부품 및 작업 범위를 확인한 뒤 비용을 안내합니다. 상담 시간은 ${INFO.hours}입니다.` },
  ];
}

export default async function RegionalConsultation({ path, name, title, lead, serviceArea, phone, crumbs,
  questions, casePath, referencePath, referenceName, ids = [], service, related = [], directory = [], parent,
}: {
  path: string; name: string; title: string; lead: string; serviceArea: string; phone: string;
  crumbs: BreadcrumbItem[]; questions: LocalQuestion[]; casePath?: string; referencePath?: string; referenceName?: string;
  ids?: string[]; service?: string; related?: AreaLink[]; directory?: AreaGroup[]; parent?: AreaLink;
}) {
  const entries = await caseDirectory();
  const evidence = regionalServiceEvidence(path);
  const exactIds = [...ids, ...(evidence?.cases.filter(item => item.atThisLocation).map(item => item.slug) ?? [])];
  const cases = selectRegionalCases(entries, { path: casePath || path, ids: exactIds, service });
  const references = !cases.length && referencePath && referencePath !== (casePath || path)
    ? selectRegionalCases(entries, { path: referencePath, service }).slice(0, 3) : [];
  return <PublicShell pinned={phone}>
    <main className="page-narrow svcd region-consultation">
      <Breadcrumb items={crumbs} schema={{ name: title, description: lead, entities: [{
        '@type': 'Service', '@id': abs(path) + '#service', name: title, description: lead, url: abs(path),
        provider: { '@id': ORGANIZATION_ID }, areaServed: { '@type': 'Place', name: serviceArea },
      }, ...localFaqEntity(questions)] }} />
      <h1>{title}</h1>
      <p className="lede">{lead}</p>
      <div id="repair">
        <div id="field-checks"><LocalQuestions questions={questions} /></div>
      </div>
      <section id="local-cases" aria-label="지역 시공사례">
        <h2>{cases.length ? `${name}에서 진행한 작업` : `${referenceName || name} 권역의 참고 사례`}</h2>
        {cases.length || references.length ? <div className="case-list-sm">
          {(cases.length ? cases : references).map(item => <CaseCardRow key={item.href} item={item} />)}
        </div> : <p className="region-empty">현재 이 지역의 공개 시공사례가 없습니다.</p>}
        <p className="region-case-link"><Link href="/cases/">전체 시공사례 보기</Link>{cases.some(item => item.kind === 'repair') && <> · <Link href="/services/repair/">자동문 수리 안내</Link></>}{cases.some(item => item.kind === 'install') && <> · <Link href="/services/install/">자동문 설치 안내</Link></>}</p>
      </section>
      <section id="neighborhoods" aria-label="다른 출장 지역">
        <h2>다른 출장 지역</h2>
        {related.length > 0 && <div className="region-link-grid">{related.map(item =>
          <Link key={item.href} href={item.href} prefetch={false}>{item.name}</Link>
        )}</div>}
        {directory.map(group => <details className="region-directory" key={group.name}>
          <summary>{group.name}</summary>
          <div className="region-link-grid">{group.links.map(item => <Link key={item.href} href={item.href} prefetch={false}>{item.name}</Link>)}</div>
        </details>)}
        <div className="related region-directory-links">
          {parent && <Link href={parent.href}>{parent.name}</Link>}
          <Link href="/areas/">전체 출장 지역 보기</Link>
        </div>
      </section>
      <div className="cta-box region-cta" id="install">
        <p className="q">{name} 출장 상담</p>
        <a className="btn btn-primary" href={'tel:' + phone}>전화 상담 {phone}</a>
        <Link className="btn btn-g100" href="/contact/#photo">사진으로 상담</Link>
      </div>
    </main>
  </PublicShell>;
}
