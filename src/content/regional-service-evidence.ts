type CaseReference = {
  slug: string;
  context: string;
  atThisLocation?: boolean;
};

export type RegionalServiceEvidence = {
  label: string;
  question: string;
  answer: string;
  checks: [condition: string, decision: string][];
  cases: CaseReference[];
  guide: { href: string; label: string };
};

const entries: Record<string, RegionalServiceEvidence> = {
  '/화성/반송동/': {
    label: '화성 반송동',
    question: '반송동 매장 자동문, 터치를 눌러도 안 열릴 때 무엇을 확인하나요?',
    answer: '실내 버튼과 실외 버튼을 따로 눌러 어느 쪽에서 문이 반응하는지 확인해 주세요. 문이 한 번 열리면 정상적으로 움직이는지까지 알려 주면, 터치 입력에 문제가 있는 구간과 주행 중 멈추는 구간을 구분할 수 있습니다.',
    checks: [
      ['터치를 몇 번 눌러야 열림', '안팎 중 어느 쪽에서 반복되는지와 버튼 종류를 알려 주세요. 장갑을 끼고 이용하는 매장은 착용 여부에 따른 차이도 확인합니다.'],
      ['문이 움직일 때만 일정 구간에서 소리가 남', '열림과 닫힘 중 소리가 나는 방향과 위치가 담긴 영상을 준비해 주세요. 기사는 행거롤러의 유격과 레일의 손상을 확인해 수리 범위를 정합니다.'],
    ],
    cases: [
      { slug: 'dongtan-dual-touch-circuit', context: '동탄권 음식점에서는 구동부가 작동하고 기존 배선도 양호해 안팎의 유선 터치 버튼을 교체했습니다. 반송동 소재로 확인되지 않은 동탄권 비교 사례입니다.' },
      { slug: 'dongtan-office-two-worn-rollers', context: '동탄권 사무실에서는 문이 움직일 때 나는 소음을 조사해 노후 롤러 두 개를 교체했습니다. 반송동 소재로 확인되지 않은 동탄권 비교 사례입니다.' },
    ],
    guide: { href: '/services/switch/', label: '유선·무선 출입 버튼 교체 서비스' },
  },
  '/화성/동탄/': {
    label: '화성 동탄',
    question: '동탄 자동문 수리는 출입 스위치와 구동부 중 어디부터 봐야 하나요?',
    answer: '같은 문에서 안팎 입력의 반응 차이를 먼저 확인합니다. 문이 출발한 뒤 소음이 나거나 멈추면, 이동 중 어느 위치에서 문제가 생기는지 영상으로 남겨 구동·주행 문제를 좁힐 수 있습니다.',
    checks: [
      ['직원이 매장 안팎에서 장갑을 끼고 출입', '착용 상태에서도 반복해서 열리는지 확인하고, 기존 배선 및 컨트롤러 입력 조건에 맞는 버튼을 선택합니다.'],
      ['방문자가 지나가는 동안 문이 계속 열려 있음', '열린 채 멈추는 상황과 통행 후 다시 닫히는 상황을 나눠 기록합니다. 안전빔 표시 변화가 보이면 함께 알려 주세요.'],
    ],
    cases: [
      { slug: 'dongtan-dual-touch-circuit', context: '음식점에서는 배선을 재사용해 유선 버튼을 설치했고 맨손과 장갑 착용 상태에서 각각 정상 개방을 확인했습니다.', atThisLocation: true },
      { slug: 'dongtan-sports-hall-safety-beam', context: '체육시설 기록에서는 통행을 감지하는 안전빔의 현장 점검과 조치 범위를 확인할 수 있습니다.', atThisLocation: true },
    ],
    guide: { href: '/guides/g04/', label: '감지센서와 안전빔을 구분하는 점검 기준' },
  },
  '/수원/영통구/': {
    label: '수원 영통구',
    question: '영통 지식산업센터 자동문이 내부에서만 늦게 열리면 무엇을 확인하나요?',
    answer: '내부 근접터치와 외부 출입 장치를 따로 작동시켜 어느 입력에서만 반응이 늦는지 확인합니다. 내부 버튼 외관과 모델명, 외부 출입 방식도 기록하면 기존 제어기와 연결 가능한 단품인지 판단하는 데 도움이 됩니다.',
    checks: [
      ['실내에서 손을 가까이 할 때만 반응이 늦음', '근접 스위치 타입과 기존 유선 연결 상태를 확인합니다. PS-100은 아래 현장에 적용한 모델입니다.'],
      ['입력은 들어오지만 문이 이동 중 멈춤', '문이 멈추는 위치와 방향을 기록합니다. 기사 점검에서 레일의 걸림이나 구동부 문제를 가려 교체 범위를 정합니다.'],
    ],
    cases: [
      { slug: 'suwon-industrial-center-ps100', context: '수원 영통권의 지식산업센터에서 내부 유선 근접터치를 PS-100으로 교체한 뒤 손을 가까이 댔을 때의 반응을 재확인했습니다.' },
    ],
    guide: { href: '/equipment/parts/244/', label: 'PS-100 근접터치의 설치·호환 조건' },
  },
  '/수원/평동/': {
    label: '수원 평동',
    question: '평동 사무실의 여닫이 출입문을 슬라이딩 자동문으로 바꿀 수 있나요?',
    answer: '문 앞의 통로 폭과 문짝이 옆으로 들어갈 공간을 함께 실측합니다. 회전 공간을 줄일 수 있어도 열리는 방향에 가구나 벽면 돌출부가 있으면, 고정창과 프레임까지 포함한 시공 범위를 검토해야 합니다.',
    checks: [
      ['출입문을 열면 공용 통로를 차지함', '문을 닫고 열었을 때의 통행 폭, 문 옆 벽 길이, 기존 문틀 안쪽 폭을 각각 확인합니다.'],
      ['상부 마감이 예정된 리모델링 현장', '모터 커버 점검 공간과 전원 인입 위치를 먼저 검토합니다. 문틀 유지 여부와 철거·마감은 견적에서 항목을 나눠 확인합니다.'],
    ],
    cases: [
      { slug: 'suwon-office-new-sliding-door', context: '평동 경매단지 사무실에서 바깥 보행 공간과 실내 가구 배치를 함께 살펴 현대자동문 슬라이딩 출입구를 설치했습니다.', atThisLocation: true },
    ],
    guide: { href: '/guides/g18/', label: '기존 문틀 활용과 철거를 나눈 설치 견적 비교' },
  },
  '/용인/상현동/': {
    label: '용인 상현동',
    question: '상현동 상가에서 장애인용 출입 버튼만 안 될 때 무엇을 바꾸나요?',
    answer: '다른 열림 입력이 작동하는지 먼저 비교합니다. 무선 버튼에만 문제가 있고 기존 제어기가 정상이며 새 장치의 수신 방식이 호환되면, 버튼과 수신기만 교체할 수 있습니다.',
    checks: [
      ['버튼 앞에서 여러 번 눌러야 열림', '버튼 표시와 문이 열리는 동작을 따로 확인합니다. 증상이 있는 버튼 위치와 기존 송신기·수신기 모델명을 알려 주세요.'],
      ['주 출입구를 계속 사용해야 함', '방문 일정 상담에서 문을 여닫는 데 지원이 필요한 이용자가 사용하는 동선과 대체 출입구를 먼저 공유해 주세요.'],
    ],
    cases: [
      { slug: 'yongin-accessible-entrance-switch', context: '상현동 상가에서 노후 무선 세트를 교체하고 기존 컨트롤러와 연결해 버튼을 눌렀을 때 열리는 동작을 확인했습니다.', atThisLocation: true },
    ],
    guide: { href: '/services/switch/', label: '자동문 무선 버튼과 수신기 점검 범위' },
  },
  '/오산/오산동/': {
    label: '오산시 오산동',
    question: '오산동 공동현관의 단종 자동문을 교체할 때 기존 로비폰을 쓸 수 있나요?',
    answer: '기존 로비폰과 내부 퇴실 버튼, 잠금장치가 새 제어기와 연결되는 조건을 각각 확인합니다. 구동장치를 교체하는 경우에도 출입 통제 장치의 교체 여부는 기존 신호 방식에 따라 별도로 결정할 수 있습니다.',
    checks: [
      ['자동문이 이동 중 멈추고 설치 모델이 단종됨', '컨트롤러·모터의 모델을 확인하고, 기사가 호환 가능한 구동 구성과 유지할 입력 장치를 구분합니다.'],
      ['공용 출입문 교체 뒤 입주민 출입 확인', '관리실과 함께 외부 호출, 내부 퇴실, 잠금 해제 후 닫힘 순서로 실제 사용할 기능을 시험합니다.'],
    ],
    cases: [
      { slug: 'osan-discontinued-drive-controls', context: '오산동 공동현관에서는 제어기·모터·전원스위치를 바꿨고 외부 로비폰과 내부 유선 터치 방식은 유지했습니다.', atThisLocation: true },
    ],
    guide: { href: '/services/motor/', label: '단종 모터와 컨트롤러의 단품·세트 판정' },
  },
  '/안성/공도읍/': {
    label: '안성 공도읍',
    question: '공도읍 매장과 공동현관의 자동문 견적에는 어떤 사진이 필요한가요?',
    answer: '건물 전체에서 어느 출입구인지 보이는 사진 한 장과 문틀·문짝이 모두 보이는 사진을 준비해 주세요. 공동현관이면 외부 호출과 내부 퇴실 버튼을, 매장이면 진열대나 현수막처럼 문 가까이에 있는 물체를 함께 보여 주세요.',
    checks: [
      ['상가 문이 손님이 지나간 뒤에도 열린 상태', '센서 아래에 고정 물체가 있는지와 스위치 입력 후 닫히지 않는 상황을 각각 기록합니다. 감지 범위 설정과 센서 교체는 기사 점검을 통해 결정합니다.'],
      ['건물 출입 방향이나 문 개폐 방식을 바꿀 계획', '기존 장비 교체, 문틀 보강, 전원 공사와 마감의 포함 범위를 각각 확인하면 견적을 같은 조건으로 비교할 수 있습니다.'],
    ],
    cases: [],
    guide: { href: '/guides/g18/', label: '설치 전 현장 조건과 교체 범위별 견적 비교' },
  },
};

export function regionalServiceEvidence(path: string) {
  return entries[path] as RegionalServiceEvidence | undefined;
}

export function documentedCaseLocations(slug: string) {
  return Object.entries(entries).flatMap(([href, entry]) =>
    entry.cases.some(reference => reference.slug === slug && reference.atThisLocation)
      ? [{ href, name: entry.label }]
      : [],
  );
}
