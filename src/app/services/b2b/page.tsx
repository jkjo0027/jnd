import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { pageMeta } from '@/lib/seo';
import { isPublicPath } from '@/lib/registry';

const path = '/services/b2b/';
const title = '자동문 B2B 협업 규격서';
const description = '인테리어 시공팀, 시설관리팀, 프랜차이즈 본사를 위한 자동문 협업 안내입니다. 개구부 실측, 상부 보강·타공, 배선 인입과 시공 인계, 세금계산서·신규 설치 A/S 확인 항목을 정리했습니다. 도면에 표시할 치수와 승인할 담당자를 확인하세요.';
export const metadata = pageMeta({ title: title + ' | 시공 준비와 인계 기준', description, path });

export default function B2BService() {
  if (!isPublicPath(path)) notFound();
  return <PublicShell>
    <main className="page-narrow guide">
      <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '서비스', path: '/services/' }, { name: title, path }]} schema={{ description }}/>
      <h1>{title}</h1>
      <p className="a">목공·금속 마감 전에 문짝 이동 공간, 상부 고정면, 배선 인입 위치를 함께 확정하면 재작업을 줄일 수 있습니다. 도면에는 아래 항목을 mm로 표시하고, 제작 치수와 타공 위치는 설치팀의 현장 실측과 승인 도면으로 확정합니다.</p>

      <h2>목공·금속 공사 전에 무엇을 비워 두나요?</h2>
      <div className="rd-table-wrap">
        <table className="rd-checks">
          <caption>제작 승인 전에 공유할 치수와 위치</caption>
          <thead><tr><th scope="col">항목</th><th scope="col">도면에 표시할 내용</th><th scope="col">확정 기준</th></tr></thead>
          <tbody>
            <tr><th scope="row">개구부</th><td>완성 바닥부터 상부까지 높이와 상·중·하 폭, 마감 전후 바닥 레벨</td><td>수평·수직과 바닥 단차를 확인하고 실제 유효 통과 폭을 별도로 표시합니다.</td></tr>
            <tr><th scope="row">문짝 이동 공간</th><td>문이 열려 머무를 왼쪽·오른쪽 길이, 고정창과 기존 문·가구 위치</td><td>편개·양개·이중슬라이딩을 선택한 뒤 문짝 이동 범위와 통행 동선을 대조합니다.</td></tr>
            <tr><th scope="row">상부 보강·타공</th><td>상부 고정면의 재질과 보강 가능한 폭·깊이, 점검 커버를 열 수 있는 공간</td><td>장비 모델과 구조체 상태를 확인한 뒤 보강 범위와 타공 중심선을 승인 도면에 표시합니다.</td></tr>
            <tr><th scope="row">배선 인입</th><td>전원 인입 쪽과 높이, 센서·안팎 스위치·출입통제 장치의 위치</td><td>자동문·전기·보안 담당자가 인입 경로와 작업 경계를 확인한 뒤 마감 일정을 잡습니다.</td></tr>
          </tbody>
        </table>
      </div>
      <p className="a"><Link href="/cases/c7/">경기광주 주택상가 설치 사례</Link>는 개구부를 W2100 × H2300 mm로 실측했습니다. 이 값은 해당 현장 기록입니다. 필요한 보강과 타공 치수는 선정한 장비와 구조체에 맞춰 도면으로 확인합니다.</p>

      <h2>팀별로 무엇을 인계하면 되나요?</h2>
      <dl className="causes">
        <div className="cause"><dt className="t">인테리어·금속 시공팀</dt><dd className="d">평면·입면, 천장과 바닥 마감 일정, 문틀과 고정창 공사 범위를 공유해 주세요. 프레임 보강을 마감으로 가리기 전에 사진과 승인 도면을 대조합니다.</dd></div>
        <div className="cause"><dt className="t">오피스·빌딩 시설관리팀</dt><dd className="d">작업 가능 시간과 대체 통행로, 입주사 안내 담당자, 기존 출입통제 및 시설 연동 여부를 정리해 주세요. 작업 뒤 개폐와 안전 감지, 출입 입력별 동작을 담당자와 확인합니다.</dd></div>
        <div className="cause"><dt className="t">프랜차이즈·무인매장 본사</dt><dd className="d">점포별 개구부 치수와 기존 문, 카드·버튼 등 출입 장치, 공사 가능 일정을 한 표로 보내 주세요. 공통 요청 사항과 점포별 현장 차이를 구분해 견적 범위를 정합니다.</dd></div>
      </dl>

      <h2>세금계산서와 하자보증은 언제 확인하나요?</h2>
      <p className="a">발주 전에 세금계산서 발행을 요청하는 사업자 정보, 공급가액과 부가세 구분, 발행 시점을 확인해 주세요. 신규 설치에는 1년 무상 A/S가 제공됩니다. 하자보증서가 필요한 현장은 서류 제출 요건과 적용 범위, 준공 인계일을 계약 전에 확인해 주세요.</p>
      <p className="a">문의에 현장 주소, 도면이나 출입문 정면 사진, 예상 공사일, 담당 공정, 필요한 준공 서류를 함께 적어 주세요.</p>
      <p className="a">사진과 도면의 입주자 연락처, 출입 비밀번호와 카드 번호는 전송 전에 가려 주세요. 문의 자료의 보관과 파기 절차는 <Link href="/privacy/">개인정보처리방침</Link>에서 확인할 수 있습니다.</p>
      <p className="a">작업장 내부의 자동문 설치를 검토할 때는 <Link href="/cases/ansan-dust-control-room/">안산 제조시설 방진실 출입구 작업 기록</Link>과 해당 현장에서 확인한 설치 조건을 참고할 수 있습니다.</p>
      <p className="a">준공 뒤에는 <Link href="/handbook/maintenance-budget/">자동문 유지관리 예산 항목</Link>과 <Link href="/about/">제이앤디시스템의 설치·A/S 지원 안내</Link>를 확인하세요.</p>
      <div className="related">
        <Link className="btn btn-primary" href="/contact/#inquiry">B2B 설치·유지관리 문의</Link>
        <Link className="btn btn-outline" href="/services/install/">자동문 설치 절차</Link>
        <Link className="btn btn-outline" href="/guides/g18/">설치 견적 항목</Link>
      </div>
    </main>
  </PublicShell>;
}
