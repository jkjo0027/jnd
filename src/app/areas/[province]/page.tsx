import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import AreaBrowser from '@/components/AreaBrowser';
import { areaEntries } from '@/lib/area-directory';
import LocalQuestions, { localFaqEntity } from '@/components/LocalQuestions';
import { consultationQuestions } from '@/components/RegionalConsultation';
import { pageMeta } from '@/lib/seo';
import { isPublicPath } from '@/lib/registry';
import { CaseCardRow } from '@/components/CaseCards';
import { caseDirectory } from '@/lib/server/case-directory';
import AuthoredList from '@/components/AuthoredList';
import { livePages } from '@/lib/server/content';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';

const P = {
    seoul: { name: '서울', path: '/areas/seoul/', title: '서울 자동문 수리·설치 | 25개 자치구 출장 안내 | 제이앤디시스템', description: '서울 25개 자치구 상가·병원·사무실·공용현관 자동문 수리와 설치. 자치구별 현장 특성, 출장 범위, 수리·설치 상담과 확인된 센서·모터 작업 안내. 평택 본사 기사 직접 출장.', lead: '서울 25개 자치구 전역에 평택 본사 기사가 직접 출장해요. 테헤란로 오피스, 홍대·연남 상권, 노원·목동 대단지 아파트, 가산·구로 지식산업센터처럼 자치구마다 현장 특성이 달라 자치구별 안내 페이지를 따로 두었어요. 금천구·용산구 등 실제 수리 사례가 있어요.' },
    gyeonggi: { name: '경기도', path: '/areas/gyeonggi/', title: '경기도 자동문 수리·설치 | 31개 시·군 출장 | 제이앤디시스템', description: '경기도 31개 시·군 자동문 출장 수리·설치. 수원 평동·금곡동, 화성 동탄·봉담읍 등 세부 지역의 출입문 고장 증상과 설치 사례, 현장 방문 전 확인할 항목을 안내합니다.', lead: '평택 진위면 본사에서 경기도 31개 시·군의 자동문 수리·설치를 상담합니다. 문이 안 열리거나 닫히다 다시 열린다면 해당 지역의 고장 접수 안내를, 새 문이나 교체를 알아본다면 설치 실측 항목을 확인하세요. 당일 방문 가능 여부는 접수할 때 안내해요.' },
} as const;
type Prov = keyof typeof P;
export const dynamicParams = false;
export function generateStaticParams() { return (Object.keys(P) as Prov[]).filter((p) => isPublicPath(P[p].path)).map((province) => ({ province })); }
export async function generateMetadata({ params }: {
    params: Promise<{
        province: string;
    }>;
}): Promise<Metadata> {
    const province = (await params).province as Prov;
    const p = P[province];
    if (!p)
        return {};
    return pageMeta({ title: p.title, description: p.description, path: p.path,
        descriptionContext: province === 'gyeonggi'
            ? ['문이 안 열리거나 닫히다 다시 열릴 때 확인할 항목과 교체·설치 전 실측 기준을 지역별로 안내합니다.']
            : undefined });
}
export default async function ProvinceHub({ params }: { params: Promise<{ province: string }> }) {
  const prov = (await params).province as Prov;
  const p = P[prov];
  if (!p || !isPublicPath(p.path)) notFound();
  const questions = consultationQuestions(p.name);
  const cases = (await caseDirectory()).filter(item => item.province === prov);
  const areas = areaEntries().filter(area => area.province === (prov === 'gyeonggi' ? '경기' : '서울'));
  // On the province page, the city/district directory already is the main navigation.
  const provinceAreas = prov === 'seoul' ? areas.map(area => ({ ...area, href: undefined })) : areas;
  return <PublicShell>
    <main className="page-narrow svcd region-consultation">
      <Breadcrumb items={[{name:'홈',path:'/'},{name:'출장 지역',path:'/areas/'},{name:p.name,path:p.path}]} schema={{name:p.name,description:p.description,entities:localFaqEntity(questions)}} />
      <h1>{p.name} 자동문 출장 안내</h1>
      <p className="lede">{p.name} 지역에서 자동문 수리·설치를 상담합니다. 지역을 선택해 현장 안내와 실제 시공사례를 확인하고 전화 또는 사진으로 상담하세요.</p>
      <LocalQuestions questions={questions} />
      <div id="local-areas"><AreaBrowser areas={provinceAreas} /></div>
      <AuthoredList pages={(await livePages()).filter(page => page.type === 'region' && page.hub === p.path)} heading={p.name + ' 추가 안내'} />
      {cases.length > 0 && <section><h2>{p.name} 시공사례</h2><div className="case-list-sm">{cases.slice(0,3).map(item=><CaseCardRow key={item.href} item={item} />)}</div><p className="region-case-link"><Link href="/cases/">전체 시공사례 보기</Link></p></section>}
      <div className="cta-box region-cta"><p className="q">{p.name} 출장 상담</p>
        <TelLink className="btn btn-primary">전화 상담 <RollingPhone h={24}/></TelLink>
        <Link className="btn btn-g100" href="/contact/#photo">사진으로 상담</Link>
      </div>
    </main>
  </PublicShell>;
}
export const dynamic = 'force-dynamic';
