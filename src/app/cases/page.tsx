import type { Metadata } from 'next';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import CaseList from '@/components/CaseList';
import { pageMeta } from '@/lib/seo';
import { caseDirectory } from '@/lib/server/case-directory';

export const metadata: Metadata = pageMeta({
    title: '자동문 시공사례 | 수리·설치 현장 기록 | 제이앤디시스템',
    description: '용인·평택·화성·수원 등 자동문 수리와 설치·교체 사례에서 고장 증상, 부품 교체 범위와 작업 후 점검 결과를 확인하세요. 지역과 작업 유형으로 기록을 찾을 수 있으며, 각 사례에서 관련 현장 상담과 기술 안내로 이동할 수 있습니다.',
    path: '/cases/',
});
export default async function Cases() {
    const records = await caseDirectory();
    return (<PublicShell>
      <main className="page cases-page">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '시공사례', path: '/cases/' }]}/>
        <h1>자동문 수리·설치 시공사례</h1>
        <p style={{ margin: '-16px 0 24px', fontSize: 'var(--fs-b)', lineHeight: 1.7, color: 'var(--g600)', maxWidth: 720 }}>지역과 작업을 선택하면 비슷한 현장을 찾을 수 있어요. 수리는 고장 증상과 교체한 부품을, 설치·교체는 기존 문 구조와 철거·실측 범위를 비교해 보세요. 상세 페이지에 점검 결과와 공개 가능한 현장 사진 또는 원문을 실었습니다.</p>
        <CaseList cases={records}/>
      </main>
    </PublicShell>);
}

export const dynamic = 'force-dynamic';
