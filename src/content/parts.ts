import records from './parts-catalog.json';
import { isPublicPath } from '@/lib/registry';

type Group = { title: string; role: string; compare: string; record: string; guide: string };
export const partGroups: Record<string, Group> = {
  operator: {
    title: '구동장치 세트', role: '문짝을 움직이는 구동장치의 구성과 개폐 형식을 대조합니다.',
    compare: '움직이는 문짝 수와 실제 열리는 방향을 먼저 구분하세요. 기존 문짝·레일·개문 입력을 유지할 경우 새 구동부의 범위가 달라집니다.',
    record: '문이 닫힌 전체 모습과 안전한 거리에서 찍은 상부 프레임을 준비하세요. 편개나 양개 표기와 함께 문짝·프레임 중 남겨야 할 부분을 메모하면 좋습니다.',
    guide: 'repair-or-replace',
  },
  motor: {
    title: '구동 모터', role: '모터 명판에 있는 모델과 출력을 기존 구동장치 내역에 대조합니다.',
    compare: '같은 시리즈라도 산업용·방화용 표기, 출력, 감속기 및 회전 정보 전달 방식이 다를 수 있습니다. 정격 출력 한 항목만 보고 부품을 대체하지 마세요.',
    record: '유지보수 기록에 적힌 기존 모터 모델, 컨트롤러 모델, 소리가 나는 이동 구간을 적어 주세요. 커버 안쪽 장치는 기사에게 확인을 맡기세요.',
    guide: 'motor-quote',
  },
  controller: {
    title: '컨트롤러', role: '자동문의 개문 입력과 구동 상태를 관리하는 제어장치입니다.',
    compare: '컨트롤러를 확인할 때는 모델 끝의 세대 표기와 사용 중인 모터를 같이 확인합니다. 카드·상부센서·비상전원 등이 이미 연결돼 있으면 그 장치도 내역에 포함하세요.',
    record: '밖에서 확인할 수 있는 오류 전체와 표시가 처음 나타난 시점, 정상인 입력과 실패하는 입력을 구분해 적어 주세요.',
    guide: 'fault-vs-mode',
  },
  backup: {
    title: '비상전원', role: '자동문에 연결되는 비상전원 장치입니다. 모델마다 적용 구성과 목표 동작을 확인해야 합니다.',
    compare: '기존 컨트롤러, 비상 시 문이 수행해야 할 동작, 시설의 소방 설비 연동 여부를 시설 관리 담당자에게 확인하세요. 판매 명칭만으로 소방 적합성이 확정되지는 않습니다.',
    record: '비상전원 교체 이력과 날짜, 외부에서 읽을 수 있는 배터리 모델, 기존 연동 검수 자료가 있으면 준비하세요.',
    guide: 'warranty-docs',
  },
  transformer: {
    title: '전원트랜스·어댑터', role: '자동문 또는 주변 장치에 전원을 공급하는 부품을 식별합니다.',
    compare: '표기된 입출력, 전류, 전원 종류와 연결 방식은 각각 확인해야 합니다. 다른 전원부의 정격을 같은 구동장치에 적용할 수 있는지는 담당자가 판단합니다.',
    record: '연결된 장치의 모델과 전원 관련 작업 이력을 정리하세요. 단자나 내부 전압은 현장 담당자가 확인합니다.',
    guide: 'fault-vs-mode',
  },
  'power-switch': {
    title: '전원스위치', role: '장치의 전원 스위치를 이용자 개문 버튼이나 운영 모드 스위치와 구분합니다.',
    compare: '판넬 모양이 비슷해도 전원, 개문, 모드 전환의 기능은 다릅니다. 설치 상태에서 스위치가 어느 장치에 연결되는지 확인한 뒤 제품을 식별합니다.',
    record: '전원스위치 외부 사진, 글자 표기, 자동문 전체 모델을 남기세요. 이상 상황에서 반복해서 전원을 조작하지 마세요.',
    guide: 'fault-vs-mode',
  },
  'mode-switch': {
    title: '키·모드 스위치', role: '관리자가 사용하는 키 조작 스위치의 모델을 확인합니다.',
    compare: '관리자가 운영 상태를 바꾸는 장치와 출입 잠금을 해제하는 장치를 구분합니다. 기존 운영 방식 및 관리 권한을 파악한 뒤 교체를 검토하세요.',
    record: '키 모양이나 등록 정보는 촬영하지 말고 전면 모델 표기와 외부에 보이는 모드 표지만 알려 주세요.',
    guide: 'fault-vs-mode',
  },
  header: {
    title: '상부 감지센서', role: '문틀 상단 장치의 모델을 확인하고 접근 감지와 문턱 안전 감지를 구분합니다.',
    compare: '같은 모델명이라도 설치 위치와 방향, 주변 간판이나 복도 통행 조건에 따라 동작이 다릅니다. 실내·외 중 어느 쪽 장치인지 먼저 확인하세요.',
    record: '장치의 위치와 접근 방향, 통행이 없을 때도 반응하는지, 문턱에 있는 별도 감지부의 위치를 기록하세요.',
    guide: 'sensor-identification',
  },
  beam: {
    title: '안전빔·렌즈·감지부', role: '측면 등의 안전 감지에 쓰이는 센서 세트, 렌즈·케이블 및 수신부를 구분합니다.',
    compare: '같은 계열에서도 렌즈, 케이블, 수신부 및 전체 세트는 범위가 다릅니다. 출입구에 어떤 조합이 쓰이는지 확인하고 연결 방식과 감지 시험을 담당자에게 맡기세요.',
    record: '센서가 있는 위치와 닫히는 단계에서 나타나는 증상을 적으세요. 감지부를 가리거나 출입구 사이에 서서 시험하지 마세요.',
    guide: 'sensor-after-service',
  },
  'sensor-bracket': {
    title: '상부센서 장착 가이드', role: '상부센서를 고정하는 부품의 외형과 구성을 확인합니다.',
    compare: '원래 센서의 결합 위치와 고정면이 맞아야 합니다. 센서 자체 고장이나 감지 문제와 부착부 파손을 먼저 구분하세요.',
    record: '상부센서 모델과 센서가 기울어 있거나 고정이 느슨해진 위치를 바닥에서 안전하게 촬영하세요.',
    guide: 'sensor-identification',
  },
  proximity: {
    title: '근접·비접촉 버튼', role: '손을 가까이 가져가면 개문 신호를 보내는 조작 장치를 확인합니다.',
    compare: '유선형과 무선형은 필요한 설치 여건이 다릅니다. 가까이 댈 때만 안 열리는지 일반 터치도 반응하지 않는지 확인하고, 무선이면 현재 수신기 내역을 찾으세요.',
    record: '버튼이 실내 또는 실외인지, 장갑을 썼을 때의 반응이 다른지, 해당 버튼만 반응하지 않는지 적어 주세요.',
    guide: 'button-light-only',
  },
  wired: {
    title: '유선 개문 스위치', role: '전선을 통해 문 열림 입력을 보내는 버튼의 모델과 설치 위치를 확인합니다.',
    compare: '버튼과 배선 또는 커버가 별도 구성인지 확인하세요. 전면 모양과는 별개로 벽면·유리 부착 여부, 배선의 연결 방식과 기존 타공 위치가 중요합니다.',
    record: '실내와 실외에서 어느 버튼인지, 장착면과 케이블 노출 여부를 남기세요. 선을 빼거나 임시로 연결할 필요는 없습니다.',
    guide: 'one-button-fails',
  },
  wireless: {
    title: '무선 개문 스위치', role: '무선으로 개문 신호를 보내는 버튼과 송수신 세트입니다.',
    compare: '외형이 비슷한 버튼도 수신기 계열이 다를 수 있습니다. 송신기만 바꿀지, 수신기를 포함해 세트로 교체할지 요청 범위를 구분하세요.',
    record: '현재 버튼의 명판과 확인 가능한 수신기 모델을 각각 적고, 두 버튼 가운데 한쪽만 실패하는지 알려 주세요.',
    guide: 'switch-replacement-record',
  },
  accessible: {
    title: '보행약자 출입 스위치', role: '보행약자 이용 출입구에서 쓰는 조작 장치와 구성 부품을 구분합니다.',
    compare: '버튼 크기뿐 아니라 앉은 상태에서 접근하기 쉬운지와 문이 움직일 때의 대기 공간을 확인합니다. 화장실이라면 개문과 사용 중 표시 등 필요한 조작을 따로 목록으로 만드세요.',
    record: '버튼 앞에 있는 장애물과 접근 방향, 실내·외에서 각각 필요한 동작, 기존 수신기 또는 버튼 모델을 기록하세요.',
    guide: 'wheelchair-route',
  },
  receiver: {
    title: '무선 수신기', role: '무선 버튼이나 리모컨이 보내는 신호를 받는 장치입니다.',
    compare: '수신기 명판과 기존 송신기의 식별 정보를 짝으로 확인하세요. 동일한 버튼 모양 또는 브랜드가 신호 호환을 뜻하지 않습니다.',
    record: '실패하는 입력이 리모컨인지 벽 버튼인지 구분하고, 수신기 표기는 기존 작업 기록을 먼저 확인하세요.',
    guide: 'switch-replacement-record',
  },
  remote: {
    title: '개문 리모컨', role: '시설 운영자가 사용할 개문 리모컨 또는 송수신 구성입니다.',
    compare: '추가 리모컨 요청과 기존 수신기까지 교체하는 작업은 범위가 다릅니다. 현재 수신기 모델 및 남겨야 할 다른 버튼을 함께 확인하세요.',
    record: '기존 리모컨의 모델, 실내 고정 버튼의 반응, 수신기 교체 이력을 알려 주세요. 등록 번호나 통제 설정은 공개하지 마세요.',
    guide: 'switch-replacement-record',
  },
  access: {
    title: '카드리더기·번호키', role: '출입 권한을 확인하는 장치입니다. 기존 구동 장치와 잠금 장치는 별개로 확인합니다.',
    compare: '카드를 인식하는 것과 문을 열어 주는 동작은 다른 단계입니다. 출입 수단, 승인 표시, 잠금 해제 및 자동문 이동을 각각 확인하도록 요청하세요.',
    record: '카드 번호와 비밀번호는 가리고 장치 모델, 실내·외 모습, 승인 직후 무엇이 작동하지 않았는지 적어 주세요.',
    guide: 'keypad-response',
  },
  lock: {
    title: '데드볼트 잠금장치', role: '출입문을 잠그는 돌출 부품을 가진 장치의 모델을 확인합니다.',
    compare: '인증 입력이 정상인데 잠금만 안 되는 경우라면 장치 고장과 문짝 정렬 문제를 함께 점검해야 합니다. 열쇠나 비밀번호 설정과 별도로 잠금장치 모델을 확인하세요.',
    record: '잠금과 해제 중 어느 쪽에서 이상이 났는지, 최근 문짝 조정 이력이 있는지 전달하세요. 커버를 열거나 잠금장치를 강제로 조작하지 마세요.',
    guide: 'access-service-boundary',
  },
  roller: {
    title: '헹거·롤러', role: '문짝의 하중을 지지하며 레일 위에서 이동하는 부품을 확인합니다.',
    compare: '롤러 한 개와 헹거 조립품은 교체 단위가 다릅니다. 롤러 지름, 결합 형태, 편개형·양개형 및 기존 문짝 수를 함께 확인하세요.',
    record: '기존 수리 내역의 모델과 문이 바닥에 끌리거나 흔들리는 구간을 전달하세요. 문짝이 레일에서 벗어나면 사용을 중단하고 점검을 요청하세요.',
    guide: 'sound-record',
  },
  guide: {
    title: '하부가이드', role: '문짝 아래에서 이동 방향과 흔들림을 제한하는 부품입니다.',
    compare: '노출형, 매립형, 포켓 등 장착 형태와 문 하부 홈을 함께 확인합니다. 바닥 마감이 바뀌었거나 신구 가이드의 결합 방식이 다르면 현장 측정이 필요합니다.',
    record: '가이드가 있는 위치와 문짝이 흔들리는 구간, 바닥 마감 교체 이력을 알려 주세요.',
    guide: 'repair-or-replace',
  },
  idler: {
    title: '종동폴리', role: '벨트가 돌아가는 경로 중 모터 반대편의 풀리 및 조립품을 식별합니다.',
    compare: '풀리 단품과 브래킷을 포함한 조립품을 구분하세요. 모터에 결합된 모터풀리와는 위치와 교체 기준이 다릅니다.',
    record: '기존 구동부 모델과 작업내역에 남은 풀리 종류, 벨트가 움직일 때 나타난 소리나 오류를 전달하세요.',
    guide: 'sound-record',
  },
  'motor-pulley': {
    title: '모터풀리', role: '모터의 회전을 벨트에 전달하는 풀리 부품입니다.',
    compare: '모터축과의 결합 형태와 사용하는 벨트 종류가 맞아야 합니다. 종동 측 부품 또는 모터 전체 교체와 구분해 점검 범위를 확인하세요.',
    record: '모터 모델과 구동부에서 소리가 난 구간을 전달하세요. 기존 부품의 형상 확인은 기사에게 맡기세요.',
    guide: 'motor-quote',
  },
  'belt-fixing': {
    title: '벨트클립·이음대', role: '벨트를 고정하거나 연결하는 부속품을 식별합니다.',
    compare: '벨트클립과 벨트 이음대는 맡은 기능이 다릅니다. 양개 문의 두 문짝 연결 구성은 편개 문 구성과 별도로 대조해야 합니다.',
    record: '문짝 수와 개폐 방향, 기존 작업지에 적힌 고정 부품을 알려 주세요. 장력 조절이나 재부착은 점검 기사에게 맡기세요.',
    guide: 'repair-or-replace',
  },
  belt: {
    title: '구동 벨트', role: '구동력을 전달하는 벨트의 모델과 규격을 확인합니다.',
    compare: '길이만 같아도 풀리와 맞물리는 규격이나 폭은 다를 수 있습니다. 기존 구동장치와 함께 확인할 항목을 정리하세요.',
    record: '구동부 모델과 장력·벨트 교체 이력을 찾아 두고 문 움직임이 어긋난 시점을 알려 주세요.',
    guide: 'sound-record',
  },
  rail: {
    title: '레일 고정 부속품', role: '구동부 레일에 쓰이는 받침대나 고정 부품입니다.',
    compare: '레일과 문짝을 연결하는 헹거 및 레일 자체의 고정부는 서로 다릅니다. 지지 상태와 결합 형태가 맞는지 점검이 필요합니다.',
    record: '구동부 명판과 레일 주변 정비 이력을 준비하세요. 레일이나 문짝이 어긋나면 사용을 중단하고 담당자에게 알려 주세요.',
    guide: 'repair-or-replace',
  },
  damper: {
    title: '반자동문 감속장치', role: '반자동 슬라이딩 문의 닫힘 동작에 관계하는 부품입니다.',
    compare: '반자동 감속장치라면 공압식 또는 속도 조절 제품의 형식과 기존 장치를 먼저 확인하세요. 일반형·고하중형은 명칭만 보고 교체하지 않습니다.',
    record: '사용자가 직접 문을 여는 구조인지와 닫히는 어느 구간에서 속도가 달라졌는지 알려 주세요.',
    guide: 'repeat-impact',
  },
};

export const partPath = (id: string) => `/equipment/parts/${id}/`;
export const publicParts = records.filter(part => isPublicPath(partPath(part.id)));
export type CatalogPart = typeof publicParts[number];

export function nextPartInCategory(part: CatalogPart, offset: -1 | 1 = 1) {
  const group = publicParts.filter(item => item.category === part.category);
  return group.length > 1 ? group[(group.indexOf(part) + group.length + offset) % group.length] : undefined;
}

export function standalonePartsForGuide(slug: string) {
  return publicParts.filter(part => partGroups[part.category]?.guide === slug && !nextPartInCategory(part));
}

export function partVariants(part: CatalogPart) {
  const sameGroup = publicParts.filter(item => item.id !== part.id && item.category === part.category);
  const rank = (item: CatalogPart) => Number(item.models.some(model => part.models.includes(model))) * 3
    + Number(item.brand !== null && item.brand === part.brand) * 2
    + Number(item.variants.some(variant => part.variants.includes(variant)));
  return sameGroup.sort((a, b) => rank(b) - rank(a)).slice(0, 4);
}
