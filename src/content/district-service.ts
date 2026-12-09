import source from './gyeonggi-districts.json';

export interface District {
  name: string;
  gu: string;
  code: string;
  legal: string[];
  total: number;
  industries: { kind: string; count: number }[];
  roads: { name: string; count: number; kinds: string[]; legal: string[]; low: number; high: number; neighbors: string[]; buildings: number; shared: {number: string; count: number; kinds: string[]} | null }[];
  focus: { kind: string; count: number; cityCount: number }[];
}
type City = { city: string; total: number; places: District[] };
const cities: Record<string, City | undefined> = source;
export const districtsFor = (rid: string) => cities[rid]?.places ?? [];
export const districtCity = (rid: string) => cities[rid]!;
export function districtLead(d: District, city: string) {
  const road = d.roads[0]?.name;
  const sector = d.industries[0].kind;
  return `${city} ${d.gu ? d.gu + ' ' : ''}${d.name} 자동문 수리·설치 안내입니다. ${road ?? d.name} 일대의 건물 주소와 ${sector} 등 점포별 출입구를 확인하고, 공동현관 수리와 전용문 설치에 필요한 사진·실측 항목을 살펴보세요.`;
}

// Each item describes a customer's building use, not a fault reported at a local business.
const intake = [
  { kind: /의원|의료|의약|병원|보건/, title: '의원·약국 출입구', repair: '휠체어나 보행기를 쓰는 손님이 통과할 때 문이 너무 일찍 닫힌다면 사용을 중단하고 대체 출입구를 안내해 주세요. 접수할 때 안쪽과 바깥쪽 중 어느 방향에서 증상이 나타났는지 알려 주면 감지 범위를 확인하는 데 도움이 됩니다.', install: '개구부의 실제 통과 폭, 대기 좌석 위치, 벽면 누름 스위치에 손이 닿는 위치를 평면도에 표시해 주세요.' },
  { kind: /교육|학원|도서/, title: '학원·교육시설', repair: '수업 교대 시간에 문이 반복해서 열린다면 대기 줄이 감지 범위에 들어오는 위치와 수업 중 한산할 때의 동작을 구분해 기록해 주세요. 어린이가 있는 통로에서는 몸으로 안전센서를 시험하지 마세요.', install: '복도 대기 공간과 교실 출입 방향을 함께 표시하면 스위치가 줄에 가려지는지, 문이 열리는 쪽에 안내대가 놓이는지 검토할 수 있습니다.' },
  { kind: /음식|한식|중식|일식|식당|간이|비알코올|주점|서양식|뷔페/, title: '음식점·카페', repair: '배달 대기 때만 출입문이 계속 열리는지, 영업 전에도 같은 증상이 있는지 구분해 주세요. 매장 앞 입간판이나 대기선과 출입문의 위치 관계가 보이는 전경이 있으면 감지 범위와 주행 문제를 구분하는 데 도움이 됩니다.', install: '식자재 수레가 들어오는 폭, 입간판 위치, 주방과 홀 사이 이동 경로를 표시해 주세요. 외부 출입문과 홀 안쪽 문은 서로 다른 실측 항목으로 견적을 받을 수 있습니다.' },
  { kind: /숙박|여행/, title: '숙박시설', repair: '객실 카드가 승인되는 시점과 로비문이 반응하는 시점을 따로 기록해 주세요. 야간 잠금 시간에만 생기는 현상인지도 접수에 포함하면 출입통제와 구동부를 구분해 점검할 수 있습니다.', install: '프런트 운영 시간, 야간 출입 방식, 여행 가방이 이동하는 유효 폭을 함께 전달해 주세요. 기존 카드 단말기를 유지해야 한다면 관리 주체의 연락 경로도 확인합니다.' },
  { kind: /자동차|운송|철물|산업|기계|인쇄|제품제작|연료|건설/, title: '작업장·자재 반입구', repair: '작업자용 출입문과 운반 장비용 문을 구분하고, 대차가 지나간 뒤 하부 가이드에 접촉 흔적이 생겼는지 바깥에서 확인해 주세요. 충돌 후 유리가 흔들리면 통행을 멈춘 상태에서 점검을 요청하세요.', install: '가장 큰 운반물의 폭과 회전 방향, 바닥 단차, 보행자용 통로를 실측 도면에 표시합니다. 차량용 개폐기라면 문 종류를 먼저 알려 주세요.' },
  { kind: /스포츠|오락|유원|공연|체육/, title: '회원제·이용시설', repair: '이용권이나 회원 인증이 성공하는지, 인증 후 잠금이 풀리는지, 문이 실제로 움직이는지를 차례로 기록하세요. 다른 출입 수단에서 같은 현상이 있는지도 점검 접수에 도움이 됩니다.', install: '입장 대기 줄, 퇴실 버튼, 직원용 통로를 별도로 표시하고 기존 회원 인증 장치를 유지할지 알려 주세요.' },
  { kind: /소매|대여|판매/, title: '판매점·대여점', repair: '진열대 배치를 바꾼 뒤부터 문이 헛열리는지, 상품 운반 카트가 지나간 뒤부터 바닥 끌림이 생겼는지 구분해 주세요. 매장 밖에서 찍은 문 전체 사진과 증상이 나타나는 위치가 유용합니다.', install: '출입구 양옆의 진열 폭과 상품 반입 통로를 확인합니다. 셔터나 보안 게이트가 있다면 닫힌 상태에서도 레일과 간섭하지 않는지 실측 대상에 포함합니다.' },
  { kind: /미용|미용실|세탁|욕탕/, title: '예약제 매장·생활서비스 점포', repair: '예약 손님이 쓰는 외부 버튼과 직원이 쓰는 실내 버튼에서 각각 반응하는지 기억나는 증상을 알려 주세요. 임대 건물이라면 매장 문과 공용 현관 중 어느 문인지 구분해 주세요.', install: '카운터에서 입구가 보이는지, 고객 대기 좌석이 문짝 이동 구간에 놓이는지, 실내 버튼 설치면이 어디인지 사진으로 남겨 주세요.' },
];
const office = { title: '사무실·공용 로비', repair: '카드 승인 표시, 잠금 해제 소리, 문짝 움직임 중 어느 단계에서 멈추는지 알려 주세요. 임차 공간의 전용문과 건물 관리실이 담당하는 공동현관은 접수 때 구분하는 것이 좋습니다.', install: '기존 출입카드 유지 여부와 퇴실 버튼 위치, 공용 복도 작업 허용 시간, 문짝이 열려 들어갈 벽면 길이를 시설 담당자와 확인하세요.' };
export function facilityNotesForSectors(sectors: string[]) {
  const choices = sectors.map(kind => ({ kind, note: intake.find(rule => rule.kind.test(kind)) ?? office }));
  return choices.filter((c, i) => choices.findIndex(other => other.note.title === c.note.title) === i).slice(0, 2);
}

export function facilityNotes(d: District) {
  return facilityNotesForSectors([...d.focus, ...d.industries].map(item => item.kind));
}
