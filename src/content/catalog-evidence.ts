import { catalogFeatures, productLabel } from './catalog-comparisons';
import { partGroups, publicParts, type CatalogPart } from './parts';
import editorial from './part-editorial.json';
import { partComparisons } from './part-comparisons';
import reviewedReleases from './catalog-evidence-releases.json';

const releasedParts = new Set<string>(reviewedReleases.parts);
const releasedComparisons = new Set<string>(reviewedReleases.comparisons);
export const usesPartEvidence = (id: string) => releasedParts.has(id);
export const usesComparisonEvidence = (slug: string) => releasedComparisons.has(slug);

type Spec = { label: string; value: string; source: string };
const records: Record<string, { lead: string; specs?: Spec[] } | undefined> = editorial;
const catalog = new Map(publicParts.map(part => [part.id, part]));

const variants = (part: CatalogPart) => catalogFeatures(part).filter(label =>
  !['유선', '무선', '리모컨'].includes(label) || part.category === 'proximity');
const modelName = (part: CatalogPart) => part.models.join('·') || productLabel(part);

function sharesModel(part: CatalogPart, candidate: CatalogPart) {
  return part.models.some(model => candidate.models.includes(model)) &&
    (!part.brand || !candidate.brand || candidate.brand === part.brand);
}

type Decision = { compare: string; isolate: string; accept: string };
const workshop: Record<string, Decision> = {
  operator: { compare: '현재 문짝을 그대로 쓰는 공사인지, 문짝까지 바꾸는 공사인지 도면에 나눠 적습니다. 벽면에 고정창이 있는 입구는 문짝이 겹쳐 들어갈 공간과 사람이 실제로 지나는 폭을 별도로 확인합니다.', isolate: '하나의 출입구에 고정창이 같이 있어도 고정창은 개폐 문짝 수에 넣지 않습니다. 편개·양개 표기와 실물의 이동 방향이 다르면 구동부 재사용을 먼저 전제로 잡지 마세요.', accept: '작업을 마치면 실외 접근, 실내 퇴실, 사람이 문턱에 머무를 때의 감지, 비상 모드의 순서로 담당자가 개폐를 확인합니다. 기존 장치 중 견적에서 제외한 항목도 인계서에 남깁니다.' },
  motor: { compare: '모터와 제어기는 별개의 명판을 확인합니다. 정격이나 외형이 비슷한 경우에도 회전 신호, 축 고정 방식, 감속기 사용 여부가 일치하는지 공급 자료에서 각각 대조해야 합니다.', isolate: '모터에서 난 소리와 벨트가 지나갈 때 생긴 소리는 발생 위치가 다릅니다. 문짝이 끝에서 충격을 받는지, 출발 직후 일정한 소리가 나는지 기록해 감속기와 주행부 확인 순서를 잡으세요.', accept: '모터만 견적에 포함됐다면 제어기·풀리·센서를 그대로 두는지 확인하세요. 재조립 후 부하가 나타났던 지점과 닫힘 직전 반전을 담당자가 다시 확인합니다.' },
  controller: { compare: '제어 장치의 세대 표시와 연결되는 모터 형식을 한 줄에 적고, 출입통제·안전센서·비상전원은 각각 다른 항목으로 구분합니다. 외함이 비슷하더라도 접지나 커넥터 배치를 추정하지 않습니다.', isolate: '카드가 승인된 때와 움직임이 시작된 때, 표시 오류를 따로 알려 주세요. 제어기가 도어를 움직이지 못하는 것인지 개문 신호가 도달하지 않는 것인지 분리할 수 있습니다.', accept: '보관할 설정값과 새로 지정할 운영 모드를 견적에서 표시해 주세요. 교체 뒤에는 작동 범위와 개문 입력, 정전 시 요구 동작을 시설 기준에 맞춰 작업자가 확인합니다.' },
  backup: { compare: '정전이나 시설 신호에서 문이 어떤 상태여야 하는지는 현장마다 다릅니다. 전원 팩의 명판, 설치 기록에 남은 제어기 이름, 시설 담당자가 확인한 비상 동작을 함께 전달합니다.', isolate: '정전 때만 문제가 생긴 기록과 정상 전원에서도 문이 멈춘 기록을 구분합니다. 비상전원과 평상시 구동부 가운데 무엇을 점검할지는 작업자가 판별해야 합니다.', accept: '배터리 팩만 바꾸는지 관련 보드와 결선도 손보는지 견적에서 확인하세요. 현장 비상 설비 시험은 시설 담당자와 작업자가 계획을 정해 시행합니다.' },
  transformer: { compare: '기존 전원부의 입력과 출력을 각각 기록합니다. 전압 숫자가 같아도 전류, 교류·직류 표시, 단자 형식, 이 전원이 공급하는 장치가 다를 수 있습니다.', isolate: '전원부만 교체하는지 부하 쪽에 결함이 있는지 판단할 때는 어떤 장치가 끊겼는지가 중요합니다. 살아 있는 표시등과 사라진 응답을 설치 담당자에게 전달해 주세요.', accept: '어댑터 없이 다른 전원을 임시로 연결하지 마세요. 제품 본체, 외부 어댑터, 연결 케이블의 공급 범위를 분리해 견적과 교체 후 동작 기록을 남깁니다.' },
  'power-switch': { compare: '전원 스위치의 글자와 기존 회로를 식별할 수 있는 유지보수 기록을 찾습니다. 누름 버튼을 닮았더라도 이용자가 문을 여는 스위치와 전원을 끊는 스위치는 용도가 다릅니다.', isolate: '사용 중 깜빡이거나 냄새가 나면 같은 동작을 반복하지 마세요. 시설 담당자에게 정지한 시점과 장치 표기, 문을 다른 방법으로 운영할 수 있는지를 알려 주세요.', accept: '새 스위치를 넣을 때 판넬 타공을 유지하는지, 단자 덮개와 고정품이 포함되는지 확인합니다. 재가동은 설치 담당자가 안전한 통행 구역을 확보한 뒤 확인합니다.' },
  'mode-switch': { compare: '운영 모드 선택용 장치는 문 열림·잠금·자동 운전 중 어떤 기능을 관리하는지부터 확인합니다. 키나 출입정보를 노출하지 않고 모드 이름과 전면의 표기를 전달하세요.', isolate: '영업 종료 뒤에만 문이 잠긴다면 고장 발주에 앞서 정상 운영 시간과 설정 권한을 확인합니다. 자동 상태에서도 개문 입력이 사라질 때와 구분해야 합니다.', accept: '관리자가 허용한 모드마다 문이 원하는 방식으로 동작하는지 담당자와 확인합니다. 기존 키를 계속 쓰는지, 모드 표기와 장착판도 바뀌는지를 인계서에 남깁니다.' },
  header: { compare: '접근 감지용 센서가 달린 위치를 내측·외측으로 구분합니다. 문을 여는 출력과 문턱의 안전 감지가 한 제품 안에 있는지는 실제 표기와 공급 설명을 대조하세요.', isolate: '햇빛이 드는 때나 매장 앞 진열대가 놓인 뒤부터 헛열림이 시작됐다면 센서 주변의 변화도 알려 주세요. 감지 위치를 확인하려고 사람이 문짝 앞에 서서 시험할 필요는 없습니다.', accept: '기존 설치판을 계속 쓰는지와 케이블 위치를 바꾸는지를 견적에 넣습니다. 교체가 끝나면 실내·외 접근과 안전 감지 범위를 담당자가 따로 확인합니다.' },
  beam: { compare: '출입구 양쪽 하단의 렌즈와 상부 수신부가 별도인지부터 확인합니다. 감지부가 프레임 속에 들어간 장치와 외부에 노출된 장치는 고정 위치를 비교하는 자료가 달라집니다.', isolate: '문이 열린 상태를 계속 유지하는지 닫히는 중 다시 열리는지 구분해 기록하세요. 광축을 막아 재현하거나 문 사이에서 시험하면 위험합니다. 문틀 충격에 의한 틀어짐은 렌즈 표면 손상과 따로 봅니다.', accept: '견적에 적힌 렌즈, 케이블, 수신부 중 기존에 남길 항목을 표시합니다. 설치 뒤 감지 범위·차단 시 반응 확인이 작업에 들어가는지 담당자에게 문의하세요.' },
  'sensor-bracket': { compare: '센서 가이드의 고정면과 센서 본체의 결합 탭을 따로 확인합니다. 타공 위치가 안 맞아 발생한 흔들림은 감지 소자 고장과 교체 범위가 다릅니다.', isolate: '사용 중 속이 비치거나 센서가 아래로 기울어진 때를 바닥에서 안전하게 촬영하세요. 본체 표시가 보이는지와 고정부에 생긴 파손을 별도 사진으로 남깁니다.', accept: '고정 가이드만 바꿀 경우 실제 감지 방향을 다시 맞출 수 있는지 확인하세요. 본체를 새로 바꾸는 견적이면 기존 가이드를 어디까지 재사용할지도 명시합니다.' },
  proximity: { compare: '접촉 없이 손을 가까이 댈 때 그 장치가 켜지는지 관찰합니다. 표면 터치에서도 반응이 없는지, 무선 수신기를 따로 사용하는지를 문의 시 구분하면 자재 범위가 달라집니다.', isolate: '두 버튼 중 한곳만 반응이 늦는 경우 주변 벽체, 버튼 위치, 손을 가져가는 방향을 비교합니다. 근접 범위를 변경하기 전에 실제 장치 종류를 확인하세요.', accept: '설치면 가까이 안내판이나 적재물이 있는지 살펴보고 배선·부착 자재를 견적에 구분합니다. 교체 후 실제 이용 경로에서 무접촉으로 열리는지 확인합니다.' },
  wired: { compare: '유리와 금속 프레임 자체에는 기존 구멍을 쓸 수 있는지 조건이 다릅니다. 고정면의 폭과 전선이 끝나는 위치를 기록하되 케이블을 떼어 확인할 필요는 없습니다.', isolate: '버튼 외관만 깨졌는지 눌러도 제어기에 반응이 전달되지 않는지를 나누어 상담합니다. 실내 버튼은 되고 바깥 버튼만 멈추는 때는 같은 작업으로 묶지 않습니다.', accept: '버튼 본체, 외장 커버, 선 재사용 여부와 기존 구멍 마감은 서로 다른 견적 항목입니다. 조립 뒤 안쪽과 바깥쪽 버튼의 동작 확인을 요청하세요.' },
  wireless: { compare: '버튼 하나를 추가하는 주문과 송신기 여러 개를 새 수신기와 함께 납품하는 주문을 구분합니다. 수신부까지 교체하면 기존 사용자에게 남겨 줄 버튼의 등록도 확인해야 합니다.', isolate: '송신기 전체가 실패하는지 특정 위치에서 한 개만 반응하지 않는지를 구분해 적으세요. 고정 버튼은 살아 있다면 무선 문제와 자동문 구동 문제를 별도로 접수할 수 있습니다.', accept: '기존 버튼을 남기는 조건을 적고 사진에서는 인증 설정을 제외합니다. 교체 뒤 서로 다른 장소에서 실내·외 버튼과 새 수신기의 개문을 담당자가 확인하도록 요청합니다.' },
  accessible: { compare: '닫힘 중간에 보호 범위가 유지되는지, 낮은 위치에서 버튼까지 접근할 통로가 있는지를 구분합니다. 화장실이라면 외부 개문과 내부 잠금·사용 중 표시 기능을 각각 적으세요.', isolate: '높이 조정이 필요한 상황과 단순 버튼 고장을 나눠 설명합니다. 기존 벽면의 설치 높이나 출입구 앞 적치물은 실제 이용 가능 여부에 영향을 주므로 현장 사진에 함께 표시해 주세요.', accept: '설치 뒤 실제 접근 동선에서 버튼이 닿는지, 이용자가 감지 범위에 있는 동안 안전하게 작동하는지 확인합니다. 저전압 신호 연결은 기존 구동팀에 대조를 요청하세요.' },
  receiver: { compare: '수신기의 종류와 기존 입력 장치를 한 묶음으로 기록합니다. 벽면 버튼과 손에 들고 다니는 리모컨을 같이 쓰는 출입구라면 각 장치가 몇 개 남아야 하는지 알려 주세요.', isolate: '수신기 자체가 전혀 응답하지 않는 상황과 특정 송신기만 실패하는 상황을 나눕니다. 판별 전에 같은 숫자가 들어간 다른 모델의 등록 가능 여부를 추정하지 마세요.', accept: '배선이나 접점 방식은 담당자가 기존 기록과 맞춰 봅니다. 같은 제품을 추가하는지, 세트로 교체하면서 기존 송신기까지 다시 등록하는지 주문서에서 확정합니다.' },
  remote: { compare: '시설 운영자가 보유한 리모컨 수와 설치된 수신기 이름을 같이 적습니다. 추가 · 분실 교체 · 전체 장비 전환 가운데 어느 상황인지에 따라 판매 단품과 묶음의 비교 대상이 달라집니다.', isolate: '리모컨 화면이나 버튼 불빛이 정상이어도 문이 반응하지 않으면 수신기 쪽 점검이 필요할 수 있습니다. 실내 고정 버튼에서 같은 현상이 발생하는지도 기록하세요.', accept: '사용자가 바뀌는 시설이라면 분실 리모컨의 권한 처리는 관리 담당자와 정합니다. 새 물품을 인계할 때는 수량, 등록 범위와 실제 사용 위치에서의 작동 여부를 확인하세요.' },
  access: { compare: '번호 입력이나 카드 인증과 실제 잠금 해제는 단계가 다릅니다. 기존 출입 통제를 그대로 쓰려면 변경되는 장치와 유지하는 장치를 요청서에 함께 적으세요.', isolate: '승인 표시가 없었던 때와 승인됐지만 잠금이 유지된 때를 구분합니다. 관리자에게 전달하는 사진에는 비밀번호, 지문·카드 번호 등 개인 정보를 넣지 않습니다.', accept: '교체 뒤 등록할 사람과 시간표는 시설 관리자가 확인할 내용입니다. 기존 전원, 잠금 부속과 퇴실 버튼을 그대로 쓸지와 배선 작업 범위를 견적에 분리해 주세요.' },
  lock: { compare: '잠금 볼트가 들어가는 받이와 제어 입력이 들어오는 본체를 구분하세요. 문이 평상시와 다른 위치에서 멈추면 본체만 바꾸어도 잠금 문제가 남을 수 있습니다.', isolate: '전원이 끊긴 경우의 요구 상태는 관리 기준을 먼저 확인하고, 정상 전원에서의 고장과 분리합니다. 유리문 전체를 억지로 밀어 정렬하거나 잠금 상태를 시험하지 마세요.', accept: '받이 재설치, 배선 보수, 잠금 해제 입력 연결을 견적에 각각 적습니다. 새 부품을 달면 닫힘 위치와 승인 뒤 볼트 동작을 시설 담당자와 확인합니다.' },
  roller: { compare: '레일에 닿는 바퀴 단품과 문짝을 매다는 브래킷 어셈블리를 구분합니다. 기존 문짝의 무게 분포, 외형 치수와 고정부를 확인해야 롤러만 교체할 수 있는지 알 수 있습니다.', isolate: '일정 위치에서만 긁히는지 주행 내내 소리가 나는지 기록합니다. 문짝이 기울거나 유리 가장자리가 바닥에 닿으면 계속 개폐하지 말고 통행을 제한해 주세요.', accept: '레일이 휘었는지와 바퀴가 닳았는지를 각각 점검받습니다. 조립 후 문짝 수평, 하부 흔들림과 닫힘 상태까지 확인되는지 견적서에서 확인하세요.' },
  guide: { compare: '바닥 고정 부속과 문짝 하부 홈의 평면을 함께 확인합니다. 재시공한 타일 높이 때문에 기존 부속이 맞지 않는 경우에는 외형이 비슷한 부품을 사는 것으로 해결되지 않습니다.', isolate: '열림 시작과 닫힘 끝 중 어느 쪽에서 흔들리는지를 전달하세요. 문이 움직이는 상태에서 가이드를 밀거나 흔들어서 유격을 재현하지 않습니다.', accept: '기존 타공을 쓸 수 있는지, 바닥 마감을 뜯거나 마감 보강이 필요한지 범위를 확인합니다. 새 가이드에 닿는 부분이 없고 정상적으로 움직이는지 담당자에게 확인받으세요.' },
  idler: { compare: '벨트가 방향을 바꾸는 종동측 부품과 모터축에 바로 연결된 부품을 구별합니다. 풀리만 공급되는지 브래킷이나 장력 조절부까지 한 조립품인지 기존 부착 사진과 대조하세요.', isolate: '소음이 벨트가 방향을 바꾸는 위치에서 발생했는지와 벨트가 심하게 비뚤어져 있는지를 외관에서 확인합니다. 장력을 직접 다시 잡기 전에 담당자에게 상태를 알립니다.', accept: '벨트의 폭·치형과 고정 부품은 품명만으로 확정할 수 없습니다. 설치 뒤 벨트가 풀리 중앙을 따라 움직이고 마찰음이 없는지 정비 담당자가 확인합니다.' },
  'motor-pulley': { compare: '모터 쪽에서 힘을 전달하는 풀리의 축 결합부와 반대편에 달린 아이들 풀리는 다른 부품입니다. 벨트 폭과 모터축 형식을 함께 비교할 자료가 필요합니다.', isolate: '구동 중 벨트가 비껴가면 모터 고정부와 종동측 정렬을 함께 봐야 합니다. 모터 모델을 찾고 동일한 소리가 문짝 이동 중 어디에서 났는지 전달하세요.', accept: '풀리와 벨트를 같이 바꾸는지, 양 끝 중 어느 쪽을 교체하는지 작업지시서에 구분합니다. 적정 장력과 간섭이 없는 주행은 설치 뒤 담당자가 점검하세요.' },
  'belt-fixing': { compare: '벨트 자체의 양쪽 끝을 잇는 부품과 문짝을 벨트에 고정시키는 부속은 역할이 다릅니다. 위치를 알 수 있게 기존 도면이나 작업 사진을 찾아 주세요.', isolate: '클립이 느슨해 보이면 그 상태로 문을 반복 작동하지 않습니다. 비대칭으로 열리는 양개 도어라면 양쪽 문짝이 어떻게 움직였는지 점검 전에 알려 주세요.', accept: '교체 뒤 벨트와 고정판의 움직임이 레일이나 다른 부품에 닿지 않는지 확인받으세요. 여닫힘 위치 조정 및 문짝 수에 맞는 세팅도 견적을 나눠 확인합니다.' },
  belt: { compare: '타이밍벨트의 폭, 치형, 피치를 각각 적습니다. 길이만으로 발주하지 말고 풀리와 장력 조절부의 기존 범위에 맞는지 정비 자료에서 확인하세요.', isolate: '벨트가 스치며 소리가 나는지, 문짝이 닫힘 위치를 잃는지 따로 알려 주세요. 벨트가 빠진 경우 손으로 재조립을 시도하지 마세요.', accept: '벨트 단품과 클립·풀리 조립품을 견적에 분리한 뒤, 담당자가 장력과 닫힘 끝 위치를 다시 확인해야 합니다.' },
  rail: { compare: '레일을 지지하는 고정 부속과 문짝을 이동시키는 행거는 역할이 다릅니다. 상부 구조에서 변형이 있는지 확인한 뒤 단품으로 조달할지 작업 범위를 정합니다.', isolate: '프레임 전체가 흔들릴 때 단순 소음 문제로 접수하지 마세요. 이동하는 문짝과 위쪽 고정부의 어느 부분이 어긋났는지 작업자에게 사진으로 남깁니다.', accept: '받침 또는 상부 보강까지 손보는지와 기존 마감이 복구되는지 견적에 항목을 나눕니다. 하중을 받는 고정 상태는 작업 담당자가 최종 확인합니다.' },
  damper: { compare: '반자동 장치에서 수동으로 문을 연 뒤 닫힘 속도가 늦춰지는지 봅니다. 문짝 재질과 무게, 부품의 고정 위치가 맞는지 자료에서 먼저 확인합니다.', isolate: '문이 끝에서 튕기는 소리, 구간 전체의 느린 닫힘, 특정 위치의 걸림은 각각 원인이 다를 수 있습니다. 힘으로 문을 더 빨리 닫아 시험하지 않습니다.', accept: '기존 감속기 전체를 바꾸는지 고정부만 보강하는지 견적에 표시합니다. 새 장치가 문짝 중량에 적합하고 닫힘 구간에서 충격이 없는지는 시운전으로 확인합니다.' },
};

const listingFacts: [RegExp, string][] = [
  [/렌즈\s*[+·]?\s*케이블|케이블\s*[+·]?\s*렌즈/, '렌즈와 케이블을 같이 적은 판매 표기라서 수신부나 증폭 유닛의 포함 여부를 별도로 살펴야 합니다. 한쪽 렌즈의 손상이나 선 절단만 있을 때의 주문 범위도 다릅니다.'],
  [/수신기.*세트|세트.*수신기/, '동봉되는 수신기 이름이 기존에 붙은 모델과 같은지 확인합니다. 묶음에 이미 버튼이 포함된 경우 별도 버튼을 중복 주문하지 않도록 수량을 대조할 수 있습니다.'],
  [/정품/, '정품 표시가 거래 조건에 포함됩니다. 공용이나 호환품 구성으로 견적을 다시 받는 경우에는 제조 주체와 공급 증빙을 구분해 남깁니다.'],
  [/호환가능|공용/, '공용·호환 표기의 대상 모델이 어디까지인지 원문을 확인해야 합니다. 구동장치나 센서의 모든 세대에 적용되는 것으로 확대해석하지 않습니다.'],
  [/전체방수|생활방수|방수/, '물에 닿는 면과 케이블 인입부를 구분해 실외 설치 조건을 확인하세요. 상품 설명에 적힌 방수 표기가 외부 연결부 전체를 포함하는지는 별도 자료로 확인합니다.'],
  [/내장|매립/, '프레임 안에 들어가는 부품은 노출 위치와 고정면을 함께 확인합니다. 밖에서 형상이 비슷해 보여도 문틀 내부 여유와 케이블 방향이 달라질 수 있습니다.'],
  [/외장|노출/, '프레임 밖으로 드러난 부품의 설치판과 선 고정 위치를 기록합니다. 외장형 표시만으로 같은 치수나 결선이라고 판단할 수 없습니다.'],
  [/편개|외도어/, '여닫는 문짝이 한 장인지 현장에서 확인한 뒤 고정창과 벽면의 가용 폭을 기록합니다. 문의 방향은 실제 이용자 쪽에서 바라본 방향으로 도면에 표시하세요.'],
  [/양개|쌍도어/, '양쪽 움직이는 문짝이 중앙에서 만나는 형태인지 확인하세요. 편개로 바꾸는 공사라면 한쪽 고정 부위와 유효 폭이 달라져 단순한 구동 세트 교체와 구분합니다.'],
  [/전용|방화용|산업용|비상/, '지정 용도와 해당 모델에서 요구한 동작을 유지보수 기록에서 확인합니다. 일반 판매 부품과 표기가 비슷해도 기존 설비의 기준을 변경하기 전에 시설 담당자에게 확인해야 합니다.'],
  [/소형|대형|미니|대\/소|롱타입/, '외장 크기의 표시와 실제 설치 폭을 대조하세요. 화면에서 보이는 크기 차이만으로 기존 타공을 사용할 수 있는지 판단하지 않습니다.'],
  [/신형|구형|년형/, '세대 구분은 품번 끝자리와 함께 봅니다. 직전 수리에서 일부 부속만 바뀌었다면 설치 당시 연도와 실제 부품의 세대가 다를 수 있습니다.'],
  [/BLDC|SMPS|[0-9]\s*[WV]|전원/, '전원이나 모터 관련 숫자가 보이더라도 커넥터 배열과 제어 방식까지 자동으로 정해지지 않습니다. 제조사 자료의 입력·출력 항목을 각각 대조하게 요청하세요.'],
  [/브라켓|브래킷|아세이|조립/, '고정부를 포함한 조립품인지 확인하고 단품과 견적 단위를 맞추세요. 볼트와 장착판을 기존 부속에서 재사용한다면 손상이 없는지도 현장 확인 대상에 넣습니다.'],
];

export function partDecision(part: CatalogPart) {
  const base = workshop[part.category];
  const tags = listingFacts.filter(([pattern]) => pattern.test(part.title)).map(([, text]) => text);
  return { ...base, tags };
}

const branchCheck: Record<string, string> = {
  operator: '실측 없이 주문하면 기존 유리와 레일을 활용할 수 있는지 확정할 수 없습니다. 작동 문짝 수와 통과 폭, 문짝을 받아 줄 측면 공간을 따로 확인하세요.',
  beam: '문턱의 안전 감지 경로에서 파손된 위치와 남아 있는 부속을 표시하세요. 센서 렌즈를 바꾸는 범위와 케이블을 새로 넣는 범위는 달라집니다.',
  wired: '기존 벽·유리 부착 위치, 배선이 나오는 방향, 안팎에서 반응하는 버튼을 구분합니다. 손상 부위가 커버에 국한되면 전체 세트가 필요한지 먼저 점검하세요.',
  receiver: '수신기에 연결할 기존 리모컨과 벽 버튼을 기기별로 적습니다. 번호가 비슷한 별도 품번은 같은 등록 방식이라는 뜻이 아니므로 직접 대체하지 않습니다.',
  wireless: '버튼만 추가할 경우 작동 중인 수신기를 그대로 쓰는지 확인합니다. 세트 견적이면 새 수신기와 함께 다시 등록할 기존 버튼의 수를 따로 적어 주세요.',
  remote: '회사에서 이미 쓰는 리모컨을 더 받는 주문인지, 송신기와 수신기를 모두 교체하는 견적인지 구분합니다. 등록 정보는 현장 관리자가 확인합니다.',
};

function seriesCode(model: string) {
  return model.match(/^[A-Z]{2,}(?=[ -])/i)?.[0]?.toUpperCase();
}

export function documentedAlternatives(part: CatalogPart, excluded?: CatalogPart) {
  const direct = new Set(partComparisons[part.id]?.alternatives ?? []);
  const series = part.models.map(seriesCode).filter(Boolean);
  const possibilities = [...catalog.values()].filter(item => item.id !== part.id && item.id !== excluded?.id)
    .flatMap(item => {
      if (direct.has(item.id)) return [{item, priority: 4, basis: '기존 비교 안내에 연결된 카탈로그 원문'}];
      if (sharesModel(part, item)) return [{item, priority: 3, basis: '같은 모델 문자열을 포함한 판매 제목'}];
      if (item.category !== part.category) return [];
      if (part.brand && item.brand === part.brand) return [{item, priority: 2, basis: '같은 제조사·품목의 다른 판매 제목'}];
      const shared = item.models.map(seriesCode).find(code => code && series.includes(code));
      return shared ? [{item, priority: 1, basis: `${shared} 접두어를 쓰는 별도 모델의 판매 제목`}] : [];
    }).sort((a, b) => b.priority - a.priority);
  return possibilities.slice(0, 3).map(({item, basis}) => ({
    item,
    basis,
    distinct: variants(item).filter(flag => !variants(part).includes(flag)),
    detail: partComparisons[item.id]?.check,
  }));
}

export function listingIntake(part: CatalogPart) {
  const marks = variants(part);
  const partModel = modelName(part);
  const group = partGroups[part.category].title;
  const table = new Map<string, string>();
  if (part.category === 'receiver' || part.category === 'wireless' || part.category === 'remote') {
    const unit = part.category === 'receiver' ? '수신기를 계속 사용할 버튼이나 리모컨' : '새 조작 장치에서 사용할 수신기';
    table.set(partModel + ' 송수신 범위', `${part.title}의 상품 원문에서 ${partModel}을 확인할 수 있습니다. ${unit}의 명판도 확인해야 이미 쓰는 장치를 그대로 둘지 판단할 수 있습니다. ${part.brand ? `${part.brand}의 다른 품번은 수신부 등록 방식까지 비교하세요.` : '제조사 표기가 생략된 목록은 공급처에서 확인 가능한 호환 자료를 별도로 요청하세요.'}`);
  } else if (part.category === 'beam' || part.category === 'header') {
    table.set(partModel + ' 감지부 확인', `${part.title} 후보를 확인할 때 현재 감지부의 설치 위치부터 보는 것이 좋습니다. 외부에 보이는 렌즈, 센서 전체, 상부에 연결되는 수신부의 이름을 각각 구별해 현장 메모에 적으세요. 맞는지 확인하려고 감지 영역에 일부러 물건을 두어 시험하지 마세요.`);
  } else if (part.category === 'wired' || part.category === 'proximity' || part.category === 'accessible') {
    table.set(partModel + ' 조작면 관찰', `${part.title}에 해당하는 외부 조작부를 촬영할 때에는 열림 버튼과 잠금 장치가 한 화면에 있다면 고장 난 부분을 표시해 주세요. 설치면이 유리인지 벽인지에 따라 기존 부착부를 재사용할 수 있는 조건이 달라집니다.`);
  } else if (['idler', 'motor-pulley', 'roller', 'rail', 'guide', 'belt', 'belt-fixing', 'damper'].includes(part.category)) {
    table.set(partModel + ' 장착 위치', `${part.title}에 대응하는 기존 부속이 상부 구동장치, 주행 레일, 문짝 하부 중 어디에 붙는지 작업 담당자에게 확인합니다. 수리가 불가능해 잠시 통행을 막은 상태라면 이전 작업 사진에서 훼손되지 않은 쪽의 결합면을 찾는 것도 좋습니다.`);
  } else if (part.models.length) {
    table.set(partModel + ' 명판 대조', `${part.title}을 검토할 때 기존 부품에 붙은 이름의 앞자리·뒷자리를 빠짐없이 대조합니다. 명판이 안 보이는 설치물이라면 커버를 임의로 열 필요 없이 이전 유지보수 내역에 적힌 제조사와 품번을 먼저 확인하세요.`);
  } else {
    table.set(group + ' 설치 흔적', `${part.title} 판매 이름에는 단일 모델 식별자가 따로 확인되지 않습니다. 사진을 보낼 때 부품이 붙어 있던 위치와 고정 방식, 실제 교체가 필요한 쪽을 표시하면 같은 종류의 다른 목록과 구분하기 쉽습니다.`);
  }
  if (marks.length) {
    table.set(marks.join('·') + ' 공급 범위', `상품 ${part.id}번의 ${marks.join('·')} 표기에서 필요한 구성을 먼저 확인하세요. ${branchCheck[part.category] ?? partGroups[part.category].record}`);
  }
  const spec = records[part.id]?.specs ?? [];
  if (spec.length) {
    table.set('실물 자료 대조', `${spec.map(row => `${row.label} ${row.value}`).join(' · ')}는 공개 사양의 값입니다. 현재 설치물의 치수나 연결 규격을 대신할 수 없으므로 기존 도면·명판에서 같은 항목을 찾아 대조하세요.`);
  }
  return [...table];
}

export function catalogEvidence(part: CatalogPart, compared?: CatalogPart) {
  const spec = records[part.id]?.specs ?? [];
  const options = variants(part);
  const candidates = publicParts.filter(item => item.id !== part.id && item.id !== compared?.id && sharesModel(part, item));
  const distinct = candidates.filter(item => item.category !== part.category ||
    variants(item).some(option => !options.includes(option)) || options.some(option => !variants(item).includes(option)));
  const byRole = [...new Set(distinct.map(item => item.category))];
  const title = productLabel(part);
  const links = [...byRole.map(role => distinct.find(item => item.category === role)!),
    ...distinct].filter((item, i, all) => all.indexOf(item) === i).slice(0, 4);
  return {
    title,
    model: modelName(part),
    options,
    spec,
    links: links.map(item => ({
      item,
      shared: part.models.filter(model => item.models.includes(model)).join('·'),
      differences: variants(item).filter(option => !options.includes(option)),
      role: partGroups[item.category].title,
    })),
  };
}

export function comparePublishedFacts(first: CatalogPart, second: CatalogPart) {
  const left = catalogEvidence(first, second);
  const right = catalogEvidence(second, first);
  const shared = sharesModel(first, second) ? first.models.filter(model => second.models.includes(model)) : [];
  const commonOptions = left.options.filter(option => right.options.includes(option));
  const leftOnly = left.options.filter(option => !right.options.includes(option));
  const rightOnly = right.options.filter(option => !left.options.includes(option));
  const labels = new Set([...left.spec, ...right.spec].map(row => row.label));
  return {
    left, right, shared, commonOptions, leftOnly, rightOnly,
    specs: [...labels].map(label => ({
      label,
      left: left.spec.find(row => row.label === label),
      right: right.spec.find(row => row.label === label),
    })),
  };
}
