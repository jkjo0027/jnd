import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  before: { type: 'string' }, after: { type: 'string' }, out: { type: 'string' },
} });
if (!values.before || !values.after || !values.out) {
  throw new Error('사용법: node scripts/plan-editorial-release.mjs --before 기준.json --after 후보.json --out 계획.json');
}
const load = async file => JSON.parse(await readFile(file, 'utf8'));
const [before, after, { records }] = await Promise.all([
  load(values.before), load(values.after), load('data/registry/publication-ledger.json'),
]);
const prior = new Map(before.pages.map(page => [page.path, page]));
const indexable = new Map(records.filter(record => record.contentStatus === 'PUBLISHED' && record.indexEligibility &&
  record.indexPolicy === 'index').map(record => [record.path, record]));
if (before.fingerprintVersion !== after.fingerprintVersion || prior.size !== before.pages.length ||
    after.pages.length !== prior.size || after.pages.length !== indexable.size ||
    new Set(after.pages.map(page => page.path)).size !== after.pages.length) {
  throw new Error('기준·후보 보고서의 URL 범위와 감사 버전을 확인하세요.');
}
const findings = new Map();
for (const finding of after.findings) {
  const items = findings.get(finding.path) ?? [];
  items.push({ rule: finding.rule, level: finding.level, detail: finding.detail });
  findings.set(finding.path, items);
}
const similarCounts = new Map();
for (const { first, second } of after.similarPairs) {
  for (const path of [first, second]) similarCounts.set(path, (similarCounts.get(path) ?? 0) + 1);
}
const pages = after.pages.map(page => {
  const previous = prior.get(page.path);
  const record = indexable.get(page.path);
  if (!previous || !record || previous.canonical !== page.canonical) {
    throw new Error(`기존 대표 주소가 누락되거나 달라졌습니다: ${page.path}`);
  }
  const changed = previous.hash !== page.hash;
  return {
    url: page.canonical,
    path: page.path,
    pageId: record.pageId,
    group: page.group,
    title: page.title,
    primaryIntent: record.primaryIntent,
    changed,
    action: changed ? 'review-for-release' : 'keep-current',
    koreanChars: { before: previous.koreanCharCount, after: page.koreanCharCount },
    lastmod: { before: previous.lastmod, after: page.lastmod },
    internalInbound: page.inbound,
    homeClickDepth: page.homeClickDepth,
    evidenceRefs: record.evidenceRefs ?? [],
    editorialFindings: findings.get(page.path) ?? [],
    similarity: { pairCount: similarCounts.get(page.path) ?? 0, nearest: page.nearest ?? null },
  };
});
const queuePriority = page => page.group === 'local-area' || page.group === 'region-service' ? 0 :
  page.path.startsWith('/equipment/parts/') ? 2 : page.path.startsWith('/equipment/compare/') ? 3 : 1;
const highOverlap = page => Number((page.similarity.nearest?.score ?? 0) > 0.50);
const sequence = pages.filter(page => page.changed).sort((a, b) =>
  Number(b.editorialFindings.length > 0) - Number(a.editorialFindings.length > 0) ||
  highOverlap(b) - highOverlap(a) ||
  queuePriority(a) - queuePriority(b) ||
  (b.similarity.nearest?.score ?? 0) - (a.similarity.nearest?.score ?? 0) ||
  a.path.localeCompare(b.path, 'ko'));
const rounds = [];
for (let i = 0; i < sequence.length; i += 25) {
  const paths = sequence.slice(i, i + 25).map(page => page.path);
  rounds.push({ round: rounds.length + 1, paths });
}
const countBy = (records, key) => records.reduce((counts, record) => {
  const value = record[key];
  counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}, {});
const report = {
  status: '로컬 검수 후보. 운영 발행 일정은 승인 후 확정.',
  audits: { before: before.scannedAt, after: after.scannedAt },
  summary: {
    addresses: pages.length,
    changed: sequence.length,
    unchanged: pages.length - sequence.length,
    changedByGroup: countBy(sequence, 'group'),
    technicalErrors: after.summary.errors,
    findingsBefore: countBy(before.findings, 'rule'),
    findingsAfter: countBy(after.findings, 'rule'),
    similarPairsBefore: countBy(before.similarPairs, 'group'),
    similarPairsAfter: countBy(after.similarPairs, 'group'),
  },
  steps: [
    '승인 전 변경 문서 중 남은 검수 항목 및 가장 비슷한 문서를 먼저 읽고, 지역 자료 범위와 제품 호환 표기를 원자료와 대조합니다.',
    '발행 승인이 오면 검수된 최종본을 한 번 배포하고 기존 주소 및 사이트맵 lastmod를 후보와 대조합니다.',
    '배포 후 변경 URL만 추려 수집 알림 대장과 대조합니다. 최근 알림이 접수된 주소는 건너뛰고 최초 발행과 수정 발행을 구분합니다.',
    '배포 직후 공개 HTML을 점검하고, 3일과 7일 뒤 문서군별 수집·색인·검색 노출 상태를 각각 기록합니다.',
  ],
  reviewRounds: rounds,
  pages,
};
await writeFile(values.out, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report.summary, null, 2));
