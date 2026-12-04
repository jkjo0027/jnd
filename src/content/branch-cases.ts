import records from './branch-cases.json';
import { areaCasePath, publicAreaCases } from './area-records';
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
    { slug: 'ansan-dust-control-room', decision: '안산 방진실 출입구의 구조와 기존 현장에서 확인된 설치 범위를 볼 수 있습니다.' },
  ],
  '/guides/g01/': [
    { slug: 'yongin-cafe-inside-wireless', decision: '안팎 중 어느 쪽 입력이 문제인지 나눠 살펴보고, 실내 무선스위치 교체로 이어진 사례입니다.' },
    { slug: 'dongtan-dual-touch-circuit', decision: '안팎 두 곳의 터치가 모두 제때 반응하지 않았고, 구동부 동작과 배선 상태를 확인한 뒤 입력 장치를 바꾼 사례입니다.' },
  ],
  '/guides/g03/': [
    { slug: 'gunpo-cafe-startup-beam-lens', decision: '군포 카페는 닫히다가 되돌아가기보다 초기 동작 뒤 열린 상태로 멈췄습니다. 안전센서 렌즈를 바꾼 뒤 같은 상태가 재현되는지 반복 개폐로 확인했습니다.' },
  ],
  '/guides/g04/': [
    { slug: 'suwon-bakery-outside-switch', decision: '수원 팔달구에서는 매장 밖 버튼 입력에만 반응하지 않았습니다. 기사가 외부 유선스위치를 바꾸고 출입 방향별 동작을 확인했습니다.' },
    { slug: 'dongtan-sports-hall-safety-beam', decision: '화성 동탄 체육시설의 안전빔 사례로, 사람 접근을 감지하는 센서와 닫힐 때 통행을 감지하는 안전장치의 점검 범위를 비교할 수 있습니다.' },
  ],
  '/guides/g05/': [
    { slug: 'incheon-error4-idler-pulley', decision: '제어기 오류 표시와 함께 구동부를 확인해 종동풀리 점검으로 이어진 기록입니다.' },
    { slug: 'uiwang-shop-drive-and-keypad', decision: '이동 속도가 떨어지면서 소음이 발생한 출입문의 구동부 교체 기록입니다.' },
  ],
  '/guides/g06/': [
    { slug: 'pyeongtaek-closing-impact-encoder', decision: '개폐 끝에서 감속하지 못한 증상을 확인하고 모터를 바꾼 현장입니다.' },
    { slug: 'suwon-market-control-impact', decision: '출입문 충격음과 제어 상태를 함께 점검한 수원 현장 기록입니다.' },
  ],
  '/guides/g11/': [
    { slug: 'incheon-error4-idler-pulley', decision: '벨트가 움직이는 경로에 있는 종동풀리를 확인한 작업 기록입니다.' },
    { slug: 'dongtan-unattended-shop-motor', decision: '화성 동탄 매장에서는 문이 출발할 때 난 소리의 원인을 레일 걸림과 구동부로 나눠 확인해 모터를 교체했습니다.' },
  ],
  '/guides/g18/': [
    { slug: 'bongdam-store-sliding-conversion', decision: '화성 봉담에서 기존 여닫이 강화유리문을 철거하고 편개 슬라이딩 자동문을 설치한 기록입니다. 출입구를 그대로 쓰는 견적과 철거를 포함한 견적의 범위를 비교할 수 있습니다.' },
    { slug: 'siheung-office-double-sliding-door', decision: '기존 문틀이 없던 시흥 사무실에서 프레임을 새로 설치하고 안팎 스위치와 외부 카드리더기를 연결했습니다.' },
  ],
  '/guides/g19/': [
    { slug: 'hwaseong-one-damaged-leaf', decision: '한쪽 문짝의 파손 상태를 확인해 필요한 교체 범위를 구분한 경우입니다.' },
    { slug: 'ansan-apartment-taeyang-operator', decision: '열림과 닫힘이 모두 불규칙한 공동현관에서 구동장치를 바꾼 작업입니다.' },
  ],
  '/guides/g20/': [
    { slug: 'suwon-academy-door-remodel', decision: '학원 리모델링 단계에서 기존 출입구와 새 자동문 시공 범위를 확인한 기록입니다.' },
    { slug: 'ansan-dust-control-room', decision: '안산 단원구 방진실에서는 전원 인입 위치와 운반 동선을 확인한 뒤 편개형 문과 고정유리로 출입구를 구성했습니다.' },
    { slug: 'siheung-office-double-sliding-door', decision: '시흥 사무실은 기존 문틀이 없는 입구에 새 프레임을 세우고, 문 양쪽의 터치 스위치와 외부 카드리더기를 연결했습니다.' },
  ],
};

const publishedEvidence = new Map([
  ...publicBranchCases.map(record => [record.slug, { href: branchCasePath(record.slug), title: record.title }] as const),
  ...publicAreaCases().map(record => [record.slug, { href: areaCasePath(record.slug), title: record.title }] as const),
]);

export function caseEvidenceForPage(path: string) {
  return (evidenceByPage[path] ?? []).flatMap(({ slug, decision }) => {
    const record = publishedEvidence.get(slug);
    return record ? [{ ...record, decision }] : [];
  });
}
