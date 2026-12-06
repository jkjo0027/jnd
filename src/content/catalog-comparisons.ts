import pairs from './part-comparison-pairs.json';
import { partGroups, publicParts, type CatalogPart } from './parts';
import { isPublicPath } from '@/lib/registry';

export const comparisonPath = (slug: string) => `/equipment/compare/${slug}/`;
const partsById = new Map(publicParts.map(part => [part.id, part]));
export const comparisons = pairs.flatMap(([first, second]) => {
  const left = partsById.get(first);
  const right = partsById.get(second);
  const slug = `${first}-${second}`;
  return left && right && isPublicPath(comparisonPath(slug)) ? [{ slug, left, right }] : [];
});
export type Comparison = typeof comparisons[number];

export function catalogFeatures(part: CatalogPart) {
  const labels = part.title.match(/렌즈|케이블|수신기|단품|세트|방화용|산업용|일반형|고하중형|편개형|양개형|매립형|내장용|외장용|방수형|생활방수|유선|무선|신형|구형|\d+(?:\.\d+)?(?:mm|W|V|핀|개)/gi) ?? [];
  return [...new Set([...part.variants, ...labels])];
}

function shortLabel(part: CatalogPart) {
  const model = part.models[0];
  if (!model) return part.title;
  const flags = part.variants.filter(v => part.title.includes(v)).slice(0, 2);
  return [part.brand, model, ...flags].filter(Boolean).join(' ');
}

const labelCounts = new Map<string, number>();
for (const part of publicParts) {
  const label = shortLabel(part);
  labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
}

export function productLabel(part: CatalogPart) {
  const label = shortLabel(part);
  return labelCounts.get(label) === 1 ? label : part.title;
}

export function comparisonSummary({left, right}: Comparison) {
  const a = productLabel(left), b = productLabel(right);
  const common = left.models.filter(model => right.models.includes(model));
  if (left.category !== right.category) {
    return `${a}는 ${partGroups[left.category].title}, ${b}는 ${partGroups[right.category].title} 항목입니다. 기존 견적에 적힌 교체 대상과 아래 두 판매 구성을 대조하세요.`;
  }
  const leftOnly = catalogFeatures(left).filter(f => !catalogFeatures(right).includes(f));
  const rightOnly = catalogFeatures(right).filter(f => !catalogFeatures(left).includes(f));
  if (leftOnly.length && rightOnly.length) return `${a}에 적힌 ‘${leftOnly.slice(0,3).join('·')}’와 ${b}의 ‘${rightOnly.slice(0,3).join('·')}’가 두 목록의 차이입니다. 주문 범위에 맞는 구성인지 아래 원문에서 확인하세요.`;
  if (leftOnly.length || rightOnly.length) {
    const options = leftOnly.length ? leftOnly : rightOnly;
    return `${a}와 ${b} 중 ‘${options.slice(0,3).join('·')}’ 표기는 ${leftOnly.length ? left.title : right.title} 목록에서 확인됩니다. 상대 품목의 포함 여부는 발주 전에 확인하세요.`;
  }
  return `${left.title}와 ${right.title}의 ${common.length ? common.join('·') + ' 계열 ' : ''}식별표입니다. 상품 번호 ${left.id}와 ${right.id}의 모델 표기와 제조사 자료를 함께 살펴보세요.`;
}

export function comparisonChecks({left, right}: Comparison) {
  const parts = [left, right];
  const rules: [RegExp, string][] = [
    [/세트|아세이/, '발주서에 필요한 구성품을 적고 이미 보유한 수신부나 고정대가 포함되는지 확인하세요.'],
    [/케이블|렌즈/, '렌즈와 배선을 모두 바꿀 때에는 송·수광부, 케이블, 커넥터가 각각 공급 범위에 들어가는지 확인하세요.'],
    [/양개|편개/, '실제 움직이는 문짝 수와 개폐 방향을 적어 견적의 도어 형식과 맞춰 보세요.'],
    [/산업용|방화용|비상/, '시설 설계서에 지정된 장치와 비상 동작을 기준으로 유지보수 담당자가 모델을 대조해야 합니다.'],
    [/방수/, '물에 노출되는 위치라면 방수 범위와 설치 조건을 판매처에 확인하세요.'],
    [/\d+W|모터/, '모터 명판과 제어기 모델을 함께 확인해야 출력과 제어 방식의 조합을 판단할 수 있습니다.'],
    [/수신기|리모컨|무선/, '기존 송신기와 수신기의 전체 모델명을 한 쌍으로 확인하세요.'],
    [/롤러|가이드|폴리/, '기존 부품의 고정 형식과 레일 또는 축의 결합부를 작업 기록에서 대조하세요.'],
  ];
  const checks: string[] = [];
  for (const [index, part] of parts.entries()) {
    const peer = parts[1-index];
    const rule = rules.find(([test]) => test.test(part.title) && !test.test(peer.title));
    if (rule) checks.push(`${part.title}을 선택할 때는 다음을 확인합니다. ${rule[1]}`);
  }
  if (!checks.length) {
    const group = partGroups[left.category];
    checks.push(`${productLabel(left)}와 ${productLabel(right)}를 구별할 때 먼저 기존 장치의 표기를 확인하세요. ${group.compare}`);
  }
  return checks;
}
