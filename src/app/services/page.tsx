import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import Icon from '@/components/Icon';
import { pageMeta } from '@/lib/seo';
import { SVCS } from '@/content/site-data';
import { isPublicPath } from '@/lib/registry';
import AuthoredList from '@/components/AuthoredList';
import { liveByType } from '@/lib/server/content';
export const metadata: Metadata = pageMeta({
    title: '자동문 서비스 안내 | 부품별 수리·설치·교체 | 제이앤디시스템',
    description: '자동문이 열리지 않거나 닫힐 때 다시 열리면 증상을 기준으로 수리 항목을 찾아보세요. 센서·스위치·컨트롤러·모터·번호키와 비상전원 점검, 출입구 실측을 통한 신규 설치, 시설관리팀과 인테리어 시공팀의 협업 범위를 안내합니다.',
    path: '/services/',
});
export default async function Services() {
    return (<PublicShell>
      <main className="page svcs">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '서비스', path: '/services/' }]}/>
        <h1>어떤 부품이 문제인가요?</h1>
        <p className="lede">고장 부위를 모를 때는 <Link href="/guides/">증상별 점검 안내</Link>를 보고, 방문 상담 전 <Link href="/areas/">출장 지역</Link>을 확인하세요.</p>
        <p><Link href="/services/b2b/">인테리어·시설관리·프랜차이즈 B2B 협업 규격서</Link></p>
        <div className="svc-list">
          {SVCS.map((v) => {
            const detail = v.route.startsWith('/services/') && !v.route.includes('#') && isPublicPath(v.route) ? v.route : null;
            const body = (<>
                <span className="ic"><Icon name={v.icon}/></span>
                <span className="tx">
                  <span className="t">{v.f || v.t}</span>
                  <span className="d">{v.d}</span>
                  <span className="items">{v.items.map((it) => <span key={it} className="tag">{it}</span>)}</span>
                </span>
                {detail && <Icon name="chevron-right" className="ch"/>}
              </>);
            return detail
                ? <Link key={v.id} id={v.id} href={detail} className="svc-item">{body}</Link>
                : <div key={v.id} id={v.id} className="svc-item">{body}</div>;
        })}
        </div>
        <section aria-labelledby="service-selection">
          <h2 id="service-selection">증상과 공사 범위로 서비스 고르기</h2>
          <p>한쪽 버튼에서만 문이 안 열리면 <Link href="/services/switch/">스위치와 수신기 점검</Link>을, 사람을 감지하지 못하거나 닫히던 문이 다시 열리면 <Link href="/services/sensor/">상부 감지와 문턱 안전 감지 점검</Link>을 살펴보세요. 개문 입력마다 같은 구간에서 멈추거나 충격음이 난다면 <Link href="/services/motor/">제어기와 구동부 점검</Link> 항목을 확인해 주세요.</p>
          <p>출입구의 문 방식이나 제작 범위를 바꿀 계획이라면 <Link href="/services/install/">신규 설치·교체 실측 안내</Link>에서 기존 문틀과 바닥 마감, 전원 인입, 유지할 출입 장치를 확인할 수 있습니다.</p>
        </section>
        <AuthoredList pages={(await liveByType('service'))} heading="추가 서비스 안내"/>
      </main>
    </PublicShell>);
}

export const dynamic = 'force-dynamic';
