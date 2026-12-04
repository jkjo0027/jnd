import neighborhoodData from './local-neighborhoods.json';
import { branchCasePath, publicBranchCases } from './branch-cases';

type Neighborhood = (typeof neighborhoodData.r48)[number];

export function neighborhoodsFor(rid: string): Neighborhood[] {
  return neighborhoodData[rid as keyof typeof neighborhoodData] ?? [];
}

export const neighborhoodPath = (cityPath: string, name: string) => `${cityPath}${name}/`;

const pyeongtaekConsultation: Record<string, [string, string, string]> = {
  송북동: [
    '시장 주변 매장과 공동현관의 버튼을 어떻게 구분하나요?',
    '매장 유리문 안쪽의 퇴실 버튼과 바깥쪽의 개문 버튼을 도면이나 사진에 따로 표시하세요. 공동현관에 카드 단말과 누름 버튼이 함께 있다면 각각의 결과를 구분해 적습니다. 버튼을 눌렀을 때 불이 들어오다가 바로 꺼지는지, 문이 움직이려는 소리만 나는지 기록하면 센서와 입력 장치 중 어느 쪽을 살필지 정하는 데 도움이 됩니다. 열렸다 닫히는 문 사이에 서서 시험하지 마세요.',
    '점포 내부에 진열대나 박스가 놓이는 경우에는 평소 배치를 유지한 모습으로 사진을 찍어 주세요. 설치 견적을 받을 때 유리면과 벽면 중 버튼을 붙일 장소, 기존 배선이 보이는 위치, 두 손에 물건을 든 이용자가 문 앞에서 대기할 자리를 구분합니다. 공동현관 수리라면 점포 영업시간 외에 입주민이 가장 많이 통행하는 시간과 시설 담당자의 연락 방법도 적어 주세요. 시장 공용 출입구를 여러 점포가 함께 사용한다면 최근 고장 접수나 교체 작업을 진행한 점포를 먼저 확인하세요. 점포마다 다른 출입 장치를 사용한다면 한곳의 버튼 상태를 나머지 출입구에 적용해 판단하지 않습니다.',
  ],
  안중읍: [
    '안중·현화 생활권 점포에서 유리문이 바닥에 닿으면 어떤 자료가 필요한가요?',
    '유리가 바닥에 닿는 자리가 출입구 안쪽인지 보행로 쪽인지 사진에 표시하세요. 문이 닫힐 때만 끌리고 열릴 때는 정상인지도 구분합니다. 최근 타일이나 매트, 문지방을 바꿨다면 공사 전후 중 언제부터 증상이 생겼는지 알려 주세요. 문을 억지로 움직여 유리 하단을 확인하지 말고 마찰 흔적이 밖에서 보이는 범위만 남기면 됩니다.',
    '노후 여닫이 유리문을 바꾸는 경우 철거 일정과 바닥을 복구할 공정을 따로 확인하세요. 매장과 보행로의 높이가 다르거나 스테인리스 문턱이 남아 있다면 실측 사진에 표시합니다. 철거 자국을 어느 업체가 어떤 마감으로 복구할지 정하고, 공사 중 입구를 사용할 수 있는 시간과 대체 통행 방법을 건물주와 협의해 주세요. 매장에 무거운 물품을 자주 들여놓는다면 카트의 폭과 진입 방향도 알려 주세요. 바닥 마감이 끝나기 전에 문턱과 바닥 가이드가 물품 반입 경로에 걸리지 않는지 현장에서 함께 확인합니다.',
  ],
  현덕면: [
    '바람이나 비가 닿는 출입구는 어떻게 점검을 요청하나요?',
    '화양·인광 생활권 바깥 출입구에서 비가 들이칠 때만 닫힘이 달라지는지, 바닥까지 젖지 않는 날에도 반복되는지 구분해 주세요. 바람의 방향을 직접 시험할 필요는 없습니다. 시설 안쪽에서 보이는 문의 끝 위치와 배수구, 처마, 벽면에 노출되는 버튼의 위치를 한 장씩 남기면 조건을 쉽게 설명할 수 있습니다.',
    '바닥을 다시 마감할 예정이라면 기존 물 흐름과 입구 높이를 사진에 표시하고, 문턱이나 가이드가 배수 경로에 걸리지 않는지 실측할 때 확인합니다. 상담에서 버튼을 달 벽과 센서가 놓일 상부 위치를 따로 표시하고, 비가 들이치는 쪽에 놓인 기존 장치에 변형이나 물자국이 있는지 알려 주세요. 닫힘이 불안정한 동안에는 문을 고정해 두고 통행하지 마세요. 같은 출입구에 잠금 장치가 붙어 있다면 문이 닫히지 않는 상황과 다 닫힌 뒤 잠기지 않는 상황을 따로 남겨 주세요. 바닥 높이나 배수 상태와는 별도로 잠금장치 위치를 점검할 수 있습니다.',
  ],
  청북읍: [
    '현곡·옥길 생활권에서 작업동 출입문을 점검할 때 무엇을 구분하나요?',
    '작업동 바깥에서 접근할 때만 늦게 열리는 경우, 통상 걷는 길과 대차를 밀고 들어가는 길을 각각 사진에 표시하세요. 안쪽 퇴실 버튼은 정상인지, 다른 출입문도 같은 현상을 보이는지 따로 알려 주세요. 단지 안에 작업동과 주거동 출입구가 함께 있다면 동 이름과 문 번호를 먼저 적어 방문할 지점을 확실히 구분합니다.',
    '교체 공사 전에는 문짝이 열릴 폭과 화물 자체가 도는 데 필요한 공간을 따로 확인하세요. 하역 시간과 화물용 승강기 예약 시간, 공사 자재 상차·반출 경로를 정리하면 작업을 중단해야 할 구간을 짧게 계획할 수 있습니다. 평소 입주자 보행 경로를 표시해 두고 문을 시험하는 동안 사용할 대체 출입구를 시설 담당자와 함께 정해 주세요. 입주 건물에 보안 출입 절차가 있으면 어느 팀의 승인 없이 출입할 수 없는지 알려 주세요. 작업자가 이용할 차량 진입 경로와 장비 반입 장소를 미리 정하면 현장 실측을 조율하기 쉽습니다.',
  ],
  서정동: [
    '서정리역 생활권에서 출퇴근 때만 문이 오래 열리면 무엇을 기록하나요?',
    '퇴근 무렵 인도에서 문 쪽으로 사람이 계속 스쳐 지나가는 경우와 매장 입구에 대기 줄이 생기는 경우를 나눠 보세요. 행인이 들어오지 않는데 문이 열리는지, 손님이 떠난 뒤에도 닫히기를 반복하는지, 출입구 앞에 광고판이나 배송 상자가 있었는지 적어 주세요. 바쁜 시간대에 감지 범위를 직접 바꾸지 말고 비교할 만한 시간과 장치 위치를 알려 주세요.',
    '출입문 설치를 상담할 때 개문 상태의 매장 입구와 인도 사이 여유 폭을 보여 주세요. 배송 기사와 손님이 같은 방향에서 오는 구조라면 어디서 두 동선이 만나는지 표시하고, 공사 중 보행 통로를 확보할 수 있는 시간을 확인합니다. 외부에서 열림 버튼을 쓸 계획이라면 동선을 돌아가거나 문짝 가까이 서지 않아도 닿는 위치를 실측에 포함하세요. 점검 전에는 점포가 문을 열어 두는 운영 시간과 문이 저절로 다시 열리기 시작한 시간을 함께 적어 주세요. 유동 인구로 문이 자주 열리는 때와 출입이 끝난 뒤에도 닫힘이 돌아오지 않는 때를 구분할 수 있습니다.',
  ],
};

export function neighborhoodConsultation(rid: string, name: string) {
  return rid === 'r53' ? pyeongtaekConsultation[name] : undefined;
}

export function sameGroupNeighborhoods(rid: string, name: string) {
  const all = neighborhoodsFor(rid);
  const current = all.find(item => item.name === name);
  if (!current) return [];
  const group = all.filter(item => item.group === current.group);
  const at = group.indexOf(current);
  if (group.length === 1) return [];
  return [group[(at + 1) % group.length], group[(at + group.length - 1) % group.length]]
    .filter((item, index, items) => items.indexOf(item) === index);
}

export function neighborhoodCases(ids: string[]) {
  return ids.flatMap(id => {
    const branch = publicBranchCases.find(c => c.slug === id);
    return branch ? [{ href: branchCasePath(id), title: branch.title, work: branch.work, result: branch.result }] : [];
  });
}
