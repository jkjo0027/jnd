import type { Metadata } from 'next';
import PriorityAreas from '@/components/PriorityAreas';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import TelLink from '@/components/TelLink';
import { RollingPhone } from '@/components/PhoneProvider';
import { pageMeta } from '@/lib/seo';
import { isPublicPath, aliasesOf } from '@/lib/registry';
import { regionPath } from '@/lib/links';
import { SERVICES } from '@/content/services';
import AuthoredList from '@/components/AuthoredList';
import { livePages } from '@/lib/server/content';
import { publicCases } from '@/lib/gate';
import { gyeonggiCasesFor, gyeonggiFieldwork } from '@/content/gyeonggi-fieldwork';
import { gyeonggiCityPath } from '@/content/gyeonggi-paths';
import { publicAreaCases, areaCasePath } from '@/content/area-records';
import { districtsFor } from '@/content/district-service';
import { neighborhoodCases, neighborhoodPath, neighborhoodsFor } from '@/content/local-neighborhoods';
import { REGIONS, SERVICE_IDS, SERVICE_BLOCKS } from '@/content/gen/compose';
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
export default async function ProvinceHub({ params }: {
    params: Promise<{
        province: string;
    }>;
}) {
    const prov = (await params).province as Prov;
    const p = P[prov];
    if (!p || !isPublicPath(p.path))
        notFound();
    const regions = REGIONS.filter((r) => r.province === prov);
    const cases = publicCases().filter((c) => c.province === prov);
    const svcs = SERVICES.filter((s) => isPublicPath(s.path));
    const cityDirectories = prov === 'gyeonggi' ? regions.flatMap(region => {
        const cityPath = gyeonggiCityPath(region.rid);
        if (!cityPath) return [];
        const places = neighborhoodsFor(region.rid).map(local => ({
            ...local, href: neighborhoodPath(cityPath, local.name),
            hasCase: neighborhoodCases(local.cases).length > 0 || cases.some(record => local.cases.includes(record.id)),
        })).filter(local => isPublicPath(local.href));
        return places.length ? [{ region, cityPath, places }] : [];
    }) : [];
    const gallery = prov === 'gyeonggi' ? publicAreaCases() : [];
    return (<PublicShell>
      <main className="page">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '출장 지역', path: '/areas/' }, { name: p.name, path: p.path }]}/>
        <h1 style={{ margin: '0 0 16px', fontSize: 'var(--fs-d)', letterSpacing: '-0.035em', fontWeight: 800, lineHeight: 1.2 }}>{p.name} 자동문 수리·설치</h1>
        <p style={{ margin: '0 0 40px', fontSize: 'var(--fs-3)', lineHeight: 1.6, color: 'var(--g600)', maxWidth: 760 }}>{p.lead}</p>
        {prov === 'gyeonggi' && <div className="related">
          <Link href="/contact/#photo">고장 사진으로 접수</Link>
          <Link href="/services/repair/">수리비와 부품 교체 범위</Link>
          <a href="#neighborhood-cases">비슷한 경기 현장 찾기</a>
          <Link href="/services/install/">설치 견적 준비</Link>
          {cityDirectories.filter(({ region }) => ['r38', 'r48', 'r53', 'r56'].includes(region.rid)).map(({ region, places }) =>
            <a key={region.rid} href={`#districts-${region.rid}`}>{region.short} {places.length}개 세부 지역 찾기</a>)}
          <a href="#local-areas">31개 시·군에서 출장 지역 찾기</a>
        </div>}
        {cityDirectories.length > 0 && <section aria-labelledby="neighborhood-cases" style={{ margin: '24px 0 32px' }}>
          <h2 id="neighborhood-cases">경기도에서 내 출입문과 비슷한 수리 기록은 어떻게 찾나요?</h2>
          <p>같은 무선버튼 고장처럼 보여도 수리 범위는 달랐습니다. 용인 양지읍 빌라에서는 정상인 구동장치를 남기고 스위치를 교체했고, 상하동 빌라에서는 송신기와 수신기의 신호가 불안정해 두 장치를 함께 바꿨습니다. 평택 지산동 기록은 버튼을 눌렀을 때의 반응보다 문이 열리고 닫히는 내내 움직임이 불안정했던 경우에 가깝습니다.</p>
          <p>시·군 이름을 펼쳐 출입구가 있는 지역을 선택하세요. ‘현장 사례 수록’은 그 지역에서 진행한 작업을 확인할 수 있는 표시입니다. 각 안내에서 고장 접수에 필요한 정보와 설치 전 실측할 위치도 볼 수 있습니다.</p>
          <ul>
            <li><Link href="/cases/ansan-e3-floor-drag/">안산 상가에서 문이 바닥에 끌린 사례</Link></li>
            <li><Link href="/cases/seongnam-public-tc500/">성남 공공시설 TC-500 센서 점검</Link></li>
            <li><Link href="/cases/c1/">용인 양지읍 빌라 무선터치 교체</Link></li>
          </ul>
          {cityDirectories.map(({ region, cityPath, places }) => <details key={region.rid} id={`districts-${region.rid}`}>
            <summary>{region.name} · {districtsFor(region.rid).length || places.length}개 읍·면·동</summary>
            <p><Link href={cityPath + '#neighborhoods'}>{region.name} 전체 읍·면·동별 수리·설치 접수 안내</Link></p>
             {districtsFor(region.rid).length > 0 && <p>행정구역별 안내 · {districtsFor(region.rid).map((d,i) => <span key={d.code}>{i > 0 && ' · '}<Link prefetch={false} href={cityPath + d.name + '/'}>{d.name}</Link></span>)}</p>}
            {[...new Set(places.map(local => local.group))].map(group => <div key={group}>
              <h3>{group}</h3>
              <ul>{places.filter(local => local.group === group).map(local => <li key={local.href}>
                <Link href={local.href}>{region.short} {local.name} 자동문 수리·설치 안내</Link> · {local.site}{local.hasCase && ' · 현장 사례 수록'}
              </li>)}</ul>
            </div>)}
          </details>)}
        </section>}
        <h2 style={{ margin: '0 0 16px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>서비스</h2>
        {prov === 'gyeonggi' && <PriorityAreas compact />}
        <div className="related">{svcs.map((s) => <Link key={s.id} href={s.path}>{s.h1}<Icon name="arrow-right" size={14}/></Link>)}</div>
        <h2 id="local-areas" style={{ margin: '0 0 8px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>{p.name} 지역별 안내</h2>
        <p style={{ margin: '0 0 24px', fontSize: 'var(--fs-s)', lineHeight: 1.6, color: 'var(--g600)' }}>지역 이름을 누르면 수리·설치 상담을 함께 볼 수 있어요. 설치 링크는 같은 지역 안내의 설치 준비 항목으로 이동하며, 공개된 전문 작업 안내가 있으면 함께 표시합니다.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,320px),1fr))', gap: 12, marginBottom: 48 }}>
          {regions.map((r) => {
            const aliases = aliasesOf(r.rid).filter((a) => a.kind === 'living-area').map((a) => a.alias);
            const links = SERVICE_IDS.map((s) => ({ s, p: regionPath(prov, r.rid, s) })).filter((x) => isPublicPath(x.p.split('#')[0]));
            const main = links.find((x) => x.s === 'repair') || links[0];
            const field = prov === 'gyeonggi' ? gyeonggiFieldwork[r.rid] : undefined;
            const branchExample = field ? gyeonggiCasesFor(r.rid)[0] : undefined;
            const galleryExample = gallery.find(c => c.rid === r.rid);
            const photoExample = field && cases.find(c => c.regionId === r.rid);
            const example = branchExample ?? (galleryExample ? { href: areaCasePath(galleryExample.slug), title: galleryExample.title }
              : photoExample ? { href: `/cases/${photoExample.id}/`, title: photoExample.title } : undefined);
            return (<article key={r.rid} id={r.rid} style={{ padding: 20, borderRadius: 'var(--r-l)', background: '#fff', boxShadow: 'var(--sh-1)', scrollMarginTop: 84 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>{main ? <Link href={main.p} style={{ color: 'var(--ink)' }}>{r.name}</Link> : r.name}{aliases.length > 0 && <small style={{ marginLeft: 8, fontSize: 'var(--fs-c)', fontWeight: 600, color: 'var(--g500)' }}>{aliases.slice(0, 3).join('·')}</small>}</h3>
                <p style={{ margin: '0 0 10px', fontSize: 'var(--fs-c)', lineHeight: 1.6, color: 'var(--g600)' }}>{r.zones.slice(0, 3).join(' · ')}</p>
                <p style={{ margin: '0 0 12px', fontSize: 'var(--fs-s)', lineHeight: 1.65, color: 'var(--g700)' }}>{field ? field.check.repair : r.profile.split('. ')[0] + '.'}</p>
                {field && main && <p><Link href={`${main.p}#field-checks`}>{field.check.site} 점검·실측 안내</Link></p>}
                {example && <p><Link href={example.href}>{example.title}</Link></p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{links.map((x) => <Link key={x.p} href={x.p} className="tag" style={{ textDecoration: 'none' }}>{prov === 'gyeonggi' && (x.s === 'repair' || x.s === 'install') ? `${r.short} ${SERVICE_BLOCKS[x.s].label}` : SERVICE_BLOCKS[x.s].label.replace('자동문 ', '')}</Link>)}</div>
              </article>);
        })}
        </div>
        <AuthoredList pages={(await livePages()).filter((x) => (x.type === 'region' || x.type === 'case') && x.hub === p.path)} heading={`${p.name} 추가 안내`}/>
        {cases.length > 0 && (<>
            <h2 style={{ margin: '0 0 16px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>{p.name} 시공사례</h2>
            <div className="case-list-sm" style={{ maxWidth: 760 }}>
              {cases.map((c) => (<Link key={c.id} href={`/cases/${c.id}/`} className="case-sm">
                  <span className="th"><img src={c.img} alt={`${c.place} ${c.title}`} loading="lazy" width={800} height={600} className="img-cover"/></span>
                  <span className="tx"><span className="k" style={{ display: 'block' }}>{c.place} · {c.svcT}</span><span className="t" style={{ display: 'block' }}>{c.title}</span></span>
                  <Icon name="chevron-right" className="ch"/>
                </Link>))}
            </div>
          </>)}
        <div className="cta-box" style={{ maxWidth: 760 }}>
          <p className="q">{p.name} 지역 자동문 출장 상담</p>
          <TelLink className="btn btn-primary"><Icon name="phone" size={20}/>전화 상담 <RollingPhone h={24}/></TelLink>
          <Link href="/contact/#inquiry" className="btn btn-g100">문의 남기기</Link>
        </div>
      </main>
    </PublicShell>);
}

export const dynamic = 'force-dynamic';
