import { branchCasePath, publicBranchCases } from './branch-cases';

type SiteCheck = { site: string; repair: string; install: string };
type RegionFieldwork = { check: SiteCheck; additional?: SiteCheck[]; cases?: string[] };

export const gyeonggiFieldwork: Record<string, RegionFieldwork> = {
  r26: { check: { site: '가평읍·설악면 외부 출입구', repair: '비에 젖은 쪽과 문이 닫히다 되돌아가는 위치를 구분해 주세요. 천장이나 문틀에서 물이 떨어지는 흔적은 센서 위치와 함께 찍어 주세요.', install: '처마가 덮는 구간과 물이 빠지는 방향을 사진에 표시해 주세요. 실외에 남는 부품과 실내에 둘 부품의 위치를 실측에서 나눕니다.' } },
  r27: { check: { site: '일산 전시·행사장 출입구', repair: '설치팀 장비가 드나드는 동안만 열려 있었는지, 행사 종료 후에도 닫히지 않았는지 시설 기록에서 확인해 주세요.', install: '평소 관람객 통과 폭과 전시 장비가 들어갈 때 필요한 폭을 따로 알려 주세요. 두 통로를 분리할 수 있는지도 확인합니다.' } },
  r28: { check: { site: '갈현·별양동 업무시설 보안 출입구', repair: '리더기에서 승인음이 난 뒤 잠금장치가 풀리는 소리와 문이 움직이는 시점을 각각 확인해 주세요. 카드 정보는 가려 주세요.', install: '방문자 호출과 직원 카드 인증을 같은 문에 받을지 정리해 주세요. 보안 장치와 문 설치의 담당 범위를 견적 전에 확인합니다.' } },
  r29: { check: { site: '소하동 업무시설 운반 통로', repair: '이동 중 멈춤과 롤러 쪽 소음을 각각 기록해 주세요. 한 증상이 사라져도 다른 증상이 남는지 알려 주면 점검 범위를 나눌 수 있어요.', install: '운반물과 손잡이의 가장 넓은 부분이 어디에 닿는지 표시하고, 새 문짝이 열려도 통행 폭을 확보할 수 있는지 확인합니다.' }, cases: ['gwangmyeong-stop-with-roller-noise'] },
  r30: { check: { site: '경안·태전동 상가와 공사 중인 출입구', repair: '인테리어 작업 전후로 같은 위치에서 멈췄는지 알려 주세요. 바닥 마감 두께가 바뀐 곳이 보이면 작업 내역과 함께 남겨 주세요.', install: '개구부 폭은 마감 전 실측인지 마감 후 실측인지 표시해 주세요. 문틀 고정 위치와 남아 있는 바닥 공정을 같이 확인합니다.' } },
  r31: { check: { site: '갈매·인창동 단지 보행 출입구', repair: '차량 차단기는 정상인데 보행문만 열리지 않는지 알려 주세요. 고장 설비와 접근할 수 있는 관리실 위치를 함께 적으면 접수가 정확해집니다.', install: '유모차나 보행 보조기 이용자가 차량을 피해서 어디로 들어오는지 표시해 주세요. 보행문 버튼은 그 동선에서 닿는 곳을 확인합니다.' } },
  r32: { check: { site: '군포역 일대 점포와 상하차 통로', repair: '개방 유지 표시가 풀린 뒤에도 문이 끝까지 닫히지 않는지 알려 주세요. 렌즈나 장애물은 직접 건드리지 않고 사진만 남겨 주세요.', install: '출입구 앞에 턱이 생기는 경우 실내외 높이 차이를 보여 주세요. 문틀을 재사용할 수 있는지와 철거 범위를 실측합니다.' }, cases: ['gunpo-cafe-startup-beam-lens'] },
  r33: { check: { site: '양촌·대곶 작업장 교대 출입문', repair: '같은 문에 표시된 증상이 교대 시간마다 다르면 당일 마지막 정상 개폐를 본 사람과 문 번호를 함께 남겨 주세요.', install: '작업자가 장갑을 착용한 채 문을 사용하는지, 방문객도 같은 버튼을 사용하는지 알려 주세요. 버튼 방식과 설치 높이를 정하는 단서예요.' } },
  r34: { check: { site: '화도·마석 가구 운반 출입구', repair: '가구를 옮기지 않는 시간에도 문이 움직일 때 소리가 나는지 확인 가능한 범위에서 기록해 주세요. 출입구의 긁힘은 양쪽 사진을 남겨 주세요.', install: '자주 옮기는 가구의 포장 폭과 카트가 방향을 트는 지점을 알려 주세요. 자동문 폭을 넓히기 전에 옆 통로의 회전 여유도 확인합니다.' } },
  r35: { check: { site: '보산·생연동 야간 운영 매장', repair: '조명이 바뀐 뒤 사람이 없어도 문이 열렸다면 문제가 생긴 시점과 출입문 쪽으로 비치는 조명 위치를 전달해 주세요.', install: '밤에 점등되는 간판 위치와 사람이 문에 접근하는 방향을 함께 표시해 주세요. 출입구 앞 조명 배치가 바뀔 예정인지도 실측 때 알려 주세요.' } },
  r36: { check: { site: '오정 작업장과 생산·사무동 연결문', repair: '설비 번호와 문짝이 움직이는 방향이 보이는 사진을 문별로 남겨 주세요. 장비 외형이 비슷해도 교체 부품은 현장에서 모델을 식별해 확인합니다.', install: '공사 구간을 돌아갈 통로가 생산 설비나 운반 동선과 겹치는지 확인해 주세요. 출입 중단이 가능한 작업 시간대를 별도로 잡습니다.' } },
  r37: { check: { site: '수정구 공공시설·판교 업무시설', repair: '상부 센서에서 접근을 감지하지 못하는 상황과 카드 승인이 됐는데 문이 움직이지 않는 상황을 나누어 알려 주세요.', install: '실측할 출입구가 공용 로비인지 입주사 전용인지 구분해 주세요. 개방 가능한 시간과 기존 출입통제 연동 담당을 각각 확인합니다.' }, cases: ['seongnam-public-tc500'] },
  r38: { check: { site: '평동·금곡동 실내 출입구와 영통 업무시설', repair: '문짝 흔들림, 터치 미응답, 소음이 함께 나타나면 시작 순서를 알려 주세요. 부품을 주문하기 전에 어떤 반응까지 정상인지 현장에서 확인합니다.', install: '기존 여닫이문이 밖의 보행이나 안쪽 집기를 가리는지, 옆으로 열리는 문을 놓을 벽이 비어 있는지 함께 봅니다.' }, cases: ['suwon-office-new-sliding-door', 'suwon-academy-door-remodel', 'suwon-industrial-center-ps100', 'suwon-floor-guide-play', 'suwon-bakery-outside-switch', 'suwon-market-control-impact', 'suwon-public-door-open-signal'] },
  r39: { check: { site: '정왕동 작업장과 배곧 상가', repair: '카트 바퀴 흔적이 보이는 구간과 문이 되돌아가는 구간이 같은지 표시해 주세요. 가루의 출처는 점검 전에는 판단하지 않아도 됩니다.', install: '바닥 물청소 경로와 카트가 지나는 방향을 알려 주세요. 문턱·버튼 위치는 고객 보행과 작업 동선을 함께 확인해 정합니다.' } },
  r40: { check: { site: '단원구 아파트·상록구 상가 출입구', repair: '바닥을 긁는 소리와 화면에 나타난 오류를 함께 전달해 주세요. 오류 번호만으로 구동부 전체 교체가 필요한지 결정하지 않습니다.', install: '정전이나 소방 연동을 위해 전원을 추가하려면 문 구동장치 모델과 건물 소방 신호 담당자를 먼저 확인해 주세요.' }, cases: ['ansan-e3-floor-drag', 'ansan-apartment-taeyang-operator', 'ansan-apartment-three-components', 'ansan-residence-motor-noise', 'ansan-hanjin-backup-addition'] },
  r41: { check: { site: '공도·원곡 창고와 출입동', repair: '하역장 장비와 출입동 보행문 중 고장 지점을 사진에 표시해 주세요. 출입 통제 중이면 만날 위치와 경비실 연락 경로도 알려 주세요.', install: '공용 진입로의 차량 시간과 작업자 보행 시간을 따로 알려 주세요. 설치 중 열어 둘 통로를 정한 뒤 철거·반입 순서를 협의합니다.' } },
  r42: { check: { site: '만안구 공동현관·동안구 업무 출입구', repair: '버튼 입력 뒤 문이 열리다 바닥에 닿는 경우와 버튼 자체가 반응하지 않는 경우를 구분해 주세요. 바닥 접촉이 보이면 반복 시험은 피합니다.', install: '기존 여닫이 유리문을 옆으로 여는 방식으로 바꾼다면 바닥 힌지 자리와 배선이 닿는 위치를 함께 보여 주세요.' }, cases: ['anyang-roller-floor-contact'] },
  r43: { check: { site: '광적·백석동 작업장 출입구', repair: '운반 포장재가 치워진 뒤에도 문이 계속 열린 상태인지 공유해 주세요. 감지 위치와 포장재 위치를 멀리서 한 사진에 담으면 비교할 수 있어요.', install: '전원 인입 위치와 가려야 할 배선 경로, 열린 문짝 옆에 적재할 곳을 표시해 주세요. 설치 후에도 감지 구간을 비워 두어야 합니다.' } },
  r44: { check: { site: '양수리·서종면 바깥쪽 상가 출입구', repair: '바람이 강할 때만 생기는지, 손님이 물러난 뒤 실제로 문이 닫히는지 기록해 주세요. 차양이나 깃발이 센서 쪽으로 흔들리는 위치도 알려 주세요.', install: '바깥 보도와 매장 바닥 높이, 빗물이 유입되는 방향을 함께 확인합니다. 보행 동선과 외부 조건을 실측 자료에 넣어 주세요.' } },
  r45: { check: { site: '가남읍 작업장·여주시 물류 출입구', repair: '운반 장비가 떠난 뒤에도 보행문이 열려 있다면 운전 모드 표시와 마지막 통행 방향을 기록해 주세요.', install: '카트 손잡이의 높이와 통과 중 사람이 서는 위치를 같이 표시해 주세요. 버튼과 센서는 장비와 보행 흐름을 나누어 위치를 검토합니다.' } },
  r46: { check: { site: '전곡·연천읍 점포와 시설 출입구', repair: '정상으로 돌아간 뒤 재현이 어렵다면 특정 요일이나 시간대, 날씨와 마지막 이용 방식을 기록해 주세요. 문제가 없던 시간도 비교 자료가 됩니다.', install: '기존 문을 빼는 시간과 새 장비를 시험할 시간을 분리해 주세요. 현장 열쇠 담당과 공사 중 대체 출입구를 먼저 정합니다.' } },
  r47: { check: { site: '세교 상가와 오산 공동현관', repair: '오래된 구동부는 제품 외부 표시와 이전 교체 기록을 먼저 보내 주세요. 현장에서 단종 여부와 유지 가능한 장치를 확인해 교체 범위를 나눕니다.', install: '신규 상가의 외부 잠금 해제와 안쪽 퇴실 동작을 구분해 알려 주세요. 번호키·터치·감지 장치가 각각 수행할 역할을 확인합니다.' }, cases: ['osan-store-entry-system', 'osan-discontinued-drive-controls'] },
  r48: {
    check: { site: '수지·상현·동천 상가와 공동현관', repair: '실내 퇴실 버튼만 늦게 반응하는지, 밖 버튼과 센서 입력도 함께 안 되는지 구분해 주세요. 상현동 사례처럼 장애인 출입 버튼은 접근 높이와 위치도 확인합니다.', install: '점포 대기 줄과 유모차·휠체어 사용자가 문을 통과하는 경로를 평면이나 사진에 표시해 주세요. 기존 문틀, 버튼 위치, 안쪽 퇴실 방법을 실측에서 나눕니다.' },
    additional: [
      { site: '기흥·동백 생활권의 상가·주거 공동현관', repair: '주출입문과 주차장 연결문의 문 번호를 각각 알려 주세요. 경비실이나 시설팀이 관찰한 카드 승인·잠금 해제·문 움직임을 별도로 전달합니다.', install: '같은 단지의 공용 출입구를 바꿀 때 평소 가장 많이 이용하는 방향과 공사 중 쓸 대체 경로를 관리실과 먼저 확인해 주세요.' },
      { site: '처인구 양지·이동·남사 작업장과 체육시설', repair: '속도가 들쑥날쑥하거나 양개 문짝의 움직임이 다르면 정상일 때와 다른 방향·구간을 남겨 주세요. 정비소에서는 전원 표시까지 꺼졌는지 확인하고 안쪽 장비는 열지 않습니다.', install: '작업 차량의 하역과 직원 보행 출입을 구분하고, 운반물 폭과 문짝이 열리는 좌우 공간을 함께 알려 주세요. 제한 구역이라면 방문자 출입 등록 방식도 준비합니다.' }
    ],
    cases: ['yongin-cafe-inside-wireless', 'yongin-accessible-entrance-switch', 'yongin-sangha-transmitter-receiver', 'yongin-garage-controller-power', 'yongin-industrial-motor-speed', 'yongin-clubhouse-double-drive'],
  },
  r49: { check: { site: '오전동·고천동 상가와 주거 출입구', repair: '초기 설정이 끝났다는 표시와 실제 반복 개폐 결과를 따로 전달해 주세요. 상가라면 비밀번호 승인과 문이 움직인 시간도 비교해 주세요.', install: '번호키 전원과 문 구동 전원을 함께 교체할지, 기존 배선 통로를 유지할지 확인할 수 있도록 문틀과 장비의 설치 위치를 찍어 주세요.' }, cases: ['uiwang-startup-controller', 'uiwang-shop-drive-and-keypad'] },
  r50: { check: { site: '민락 상가와 의정부역 공용 로비', repair: '입간판 이동이나 장식 설치 뒤 문이 열리는 위치가 달라졌다면 문과 물건 사이 위치를 사진으로 남겨 주세요.', install: '같은 입구에서 방문객 대기 줄과 통과 인원이 겹치는 시간대를 알려 주세요. 실제 대기 위치가 센서 감지 범위와 겹치는지 확인합니다.' } },
  r51: { check: { site: '부발·마장·호법 출입동과 하역 구역', repair: '문짝에 물류 장비 접촉 흔적이 있으면 어떤 쪽에 생겼는지 표시해 주세요. 유리가 손상된 경우 현장 통행을 우선 관리합니다.', install: '하역 구간에서 사용하는 비접촉 버튼과 접근 보조 버튼을 누가 쓰는지 구분해 주세요. 보행문까지의 접근 경로를 함께 실측합니다.' } },
  r52: { check: { site: '파주출판단지·운정 상가', repair: '운반 카트가 멈춰 있을 때도 문 자체에서 마찰음이 나는지 기록해 주세요. 소리가 나는 위치가 상부인지 바닥 쪽인지 알면 점검을 준비할 수 있어요.', install: '일상 통행과 행사 때 자재를 들이는 경로가 같으면 행사 시 임시 경로를 정해 주세요. 가장 큰 운반물이 방향을 돌리는 구간도 필요합니다.' } },
  r53: {
    check: { site: '진위·고덕 산업시설과 물류 동선', repair: '진위면 본사에서 접수합니다. 정문이 여러 곳이면 방문 등록에 쓸 게이트, 건물 동, 고장 난 보행 출입문의 번호를 알려 주세요. 장비 표시는 현장 담당자가 외부에서 확인할 수 있는 범위면 충분해요.', install: '보행문과 차량·운반 통로를 표시하고, 생산·하역을 멈출 수 있는 시간과 전원 작업 담당자를 구분해 주세요.' },
    additional: [
      { site: '송탄·지산·서정 공동현관과 매장', repair: '지산동 사례처럼 여러 구동부가 닳았을 때는 문짝과 레일을 포함해 유지할 범위를 확인합니다. 스위치만 안 되는 상황이라면 밖 버튼과 실내 입력을 각각 기록해 주세요.', install: '기존 유리·문틀을 재사용하려면 마감 손상과 가동 폭이 보이는 사진을 보내 주세요. 바닥 복구가 필요한지도 실측에서 확인합니다.' },
      { site: '비전·세교·고덕 매장과 안중·포승 시설', repair: '문이 끝 구간에서 부딪히는지, 운전 도중 멈추는지 알려 주세요. 포승처럼 시설 내 통행 규칙이 있는 곳은 접근 가능한 출입구와 연락 담당자를 같이 적어 주세요.', install: '장비 반입차가 설 위치와 유리 반입 경로, 개점 또는 출입 제한 시간을 알려 주세요. 현장 작업은 사용 시간과 설치 중 대체 출입을 맞춰 준비합니다.' }
    ],
    cases: ['pyeongtaek-jisan-multiple-wear', 'pyeongtaek-arcade-remote-and-touch', 'pyeongtaek-closing-impact-encoder'],
  },
  r54: { check: { site: '가산·신북 제조시설과 소흘 상가', repair: '바닥 자국을 발견한 날과 최초 마찰음이 난 때가 다르다면 두 시점을 구분해 주세요. 자재 접촉이 확인되면 적재 위치도 알려 주세요.', install: '반출 차량과 작업 장비가 진입할 문을 분리할 수 있는지 공장 담당자와 확인해 주세요. 롤러나 문틀이 닿는 바닥 마감 일정도 공유합니다.' } },
  r55: { check: { site: '미사강변 상가와 감일 공동현관', repair: '에어커튼이 꺼진 시간에도 문이 다시 열렸는지 관찰을 나누어 남겨 주세요. 감지 위치는 출입구 사진에서 표시합니다.', install: '유모차가 안쪽 대기 줄을 지나 출입문으로 접근하는 방향을 확인해 주세요. 넓이와 함께 버튼에 손이 닿는 위치를 실측합니다.' } },
  r56: { check: { site: '동탄·병점 매장, 봉담·남양 출입구', repair: '동탄 유선터치 사례처럼 안팎 입력을 따로 살펴보고 장갑 착용 등 실제 사용 조건도 알려 주세요. 접촉 불량과 구동 소음은 발생 지점을 분리해 기록합니다.', install: '봉담 사례처럼 여닫이 강화유리문을 옆으로 열리게 바꾼다면 철거할 부분과 새 문짝이 움직일 벽면을 확인해 주세요.' }, cases: ['dongtan-dual-touch-circuit', 'bongdam-store-sliding-conversion', 'dongtan-office-two-worn-rollers', 'dongtan-sports-hall-safety-beam', 'dongtan-unattended-shop-motor', 'byeongjeom-apartment-motor-vibration', 'byeongjeom-study-cafe-hanger', 'dongtan-branch-damaged-glass', 'hwaseong-one-damaged-leaf', 'byeongjeom-glass-door-lock', 'hwaseong-proximity-button-response'] },
};

const fieldCaseBySlug = new Map(publicBranchCases.map(c => [c.slug, c]));

// One meaningful title detail per city, drawn from the field checks or the published work below.
export const gyeonggiSearchTopic: Record<string, string> = {
  r26: '비 맞는 외부 출입구', r27: '일산 전시·상가 출입구', r28: '카드키·잠금 연동',
  r29: '멈춤·롤러 소음', r30: '상가 문틀·바닥 실측', r31: '공동현관 보행문',
  r32: '닫힘 불량·안전센서', r33: '산업시설 출입문', r34: '운반 통로 폭 실측',
  r35: '조명과 센서 반응', r36: '생산동 연결 출입구', r37: '판교 업무시설·카드키',
  r38: '상가 스위치·슬라이딩', r39: '배곧 상가·정왕 작업장', r40: '바닥 마찰·구동부',
  r41: '물류·공장 보행 출입구', r42: '유리문 교체·롤러', r43: '적재 구간 센서',
  r44: '바람·외부 배수', r45: '물류 출입문과 카트', r46: '간헐 고장·공사 준비',
  r47: '세교 상가·단종 부품', r48: '처인·기흥·수지 출장', r49: '컨트롤러·번호키',
  r50: '민락 상가 감지 범위', r51: '하역장 보행 출입문', r52: '운정 상가·문 마찰음',
  r53: '진위 본사 출장', r54: '공장 출입구 바닥 마찰', r55: '미사 상가 센서·에어커튼',
  r56: '동탄·병점·봉담 출장',
};

export function gyeonggiRegionForCase(slug: string) {
  return Object.keys(gyeonggiFieldwork).find(rid => gyeonggiFieldwork[rid].cases?.includes(slug));
}

export function gyeonggiCasesFor(rid: string) {
  return (gyeonggiFieldwork[rid]?.cases ?? []).flatMap(slug => {
    const record = fieldCaseBySlug.get(slug);
    return record ? [{ ...record, href: branchCasePath(slug) }] : [];
  });
}
