import records from './branch-cases.json';
import { isPublicPath } from '@/lib/registry';

export const branchCasePath = (slug: string) => `/cases/${slug}/`;
export const publicBranchCases = records.filter(record => isPublicPath(branchCasePath(record.slug)));
export type BranchCase = typeof publicBranchCases[number];

export const casePartGroups: Record<string, string> = { control: 'controller', power: 'backup', door: 'operator' };

export function casesForPartGroup(category: string) {
  return publicBranchCases.filter(record => (casePartGroups[record.category] ?? record.category) === category);
}


// The link text explains which part of the case helps with the current decision.
const evidenceByPage: Record<string, { slug: string; decision: string }[]> = {
  '/services/repair/': [
    { slug: 'yongin-cafe-inside-wireless', decision: '실내 버튼에서만 간헐적으로 열리지 않을 때, 문제가 있는 입력 장치를 찾아 교체한 사례입니다.' },
    { slug: 'nowon-dormitory-direction-e6', decision: '방향 설정 실패와 시험 중 새로 나타난 오류를 구분해 컨트롤러와 모터를 차례로 점검한 사례입니다.' },
    { slug: 'seongbuk-villa-operator-guide-safety', decision: '구동부와 하부가이드까지 노후한 공동현관에서 일괄 정비 범위와 작업 뒤 시험 항목을 확인할 수 있습니다.' },
  ],
  '/services/install/': [
    { slug: 'suwon-office-new-sliding-door', decision: '바깥 보행 공간과 안쪽 집기 배치가 모두 제약된 사무실에서 여닫이문을 옆으로 열리는 문으로 바꿨습니다.' },
    { slug: 'osan-store-entry-system', decision: '상가 출입구를 새로 만들면서 편개 자동문, 번호키, 유선스위치, 안전빔을 함께 적용했습니다.' },
  ],
  '/guides/g01/': [
    { slug: 'yongin-cafe-inside-wireless', decision: '안팎 중 어느 쪽 입력이 문제인지 나눠 살펴보고, 실내 무선스위치 교체로 이어진 사례입니다.' },
    { slug: 'dongtan-dual-touch-circuit', decision: '안팎 두 곳의 터치가 모두 제때 반응하지 않았고, 구동부 동작과 배선 상태를 확인한 뒤 입력 장치를 바꾼 사례입니다.' },
  ],
};

export function branchCaseEvidence(path: string) {
  return (evidenceByPage[path] ?? []).flatMap(({ slug, decision }) => {
    const record = publicBranchCases.find(caseRecord => caseRecord.slug === slug);
    return record ? [{ href: branchCasePath(slug), title: record.title, decision }] : [];
  });
}
