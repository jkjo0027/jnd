import { randomUUID } from 'node:crypto';
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { encodePathname, normalizePathname } from '../src/lib/url-path.ts';
import { FINGERPRINT_VERSION } from './search-fingerprint.ts';

const SITE = 'https://jndsystem.kr';
const endpoints = {
  shared: 'https://api.indexnow.org/indexnow',
  naver: 'https://searchadvisor.naver.com/indexnow',
} as const;
const LASTMOD_REGISTRY = 'data/registry/content-lastmod.json';

type AuditPage = { path: string; canonical: string; hash: string; status: number; noindex: boolean; lastmod: string };
type Report = { source: string; summary: { errors: number }; pages: AuditPage[]; fingerprintVersion: number };

function readPublicUrls(report: Report) {
  if (report.fingerprintVersion !== FINGERPRINT_VERSION) {
    throw new Error('기준·현재 보고서를 동일한 최신 검수 버전으로 다시 생성하세요.');
  }
  if (report.summary?.errors !== 0 || !Array.isArray(report.pages)) {
    throw new Error('기술 오류가 없는 SEO·GEO 검수 보고서가 필요합니다.');
  }
  const pages = new Map<string, AuditPage>();
  for (const page of report.pages) {
    const url = new URL(page.canonical);
    if (url.origin !== SITE || url.search || url.hash || page.status !== 200 ||
        page.noindex || typeof page.lastmod !== 'string' || !Number.isFinite(Date.parse(page.lastmod)) ||
        !/^[a-f0-9]{64}$/u.test(page.hash) ||
        normalizePathname(url.pathname) !== page.path || page.canonical !== SITE + encodePathname(url.pathname) ||
        pages.has(url.href)) {
      throw new Error('변경 비교에 사용할 수 없는 공개 URL입니다. ' + page.path);
    }
    pages.set(url.href, page);
  }
  if (!pages.size) throw new Error('공개 URL이 없는 보고서입니다.');
  return pages;
}

async function updateLastmod(pages: AuditPage[]) {
  if (!pages.length) return;
  const { records } = JSON.parse(await readFile('data/registry/publication-ledger.json', 'utf8')) as {
    records: { path: string; pageId: string; contentStatus: string; indexEligibility: boolean; indexPolicy: string;
      publishedAt?: string; updatedAt: string }[];
  };
  const published = new Map(records.filter(record => record.contentStatus === 'PUBLISHED' &&
    record.indexEligibility && record.indexPolicy === 'index').map(record => [record.path, record]));
  const lastmods = JSON.parse(await readFile(LASTMOD_REGISTRY, 'utf8')) as Record<string, string>;
  const stamp = new Date().toISOString();
  for (const page of pages) {
    const record = published.get(page.path);
    if (!record) throw new Error('발행 대장에 없는 문서는 발행 도구에서 수정일을 기록하세요. ' + page.path);
    const saved = lastmods[record.pageId] || record.publishedAt || record.updatedAt;
    if (Date.parse(saved) !== Date.parse(page.lastmod)) {
      throw new Error('검수 이후 대장의 수정일이 달라졌습니다. 최신 로컬 빌드를 다시 검사하세요. ' + page.path);
    }
    lastmods[record.pageId] = stamp;
  }
  const temporary = LASTMOD_REGISTRY + '.' + randomUUID() + '.tmp';
  await writeFile(temporary, JSON.stringify(lastmods, null, 1) + '\n', { flag: 'wx' });
  try {
    await rename(temporary, LASTMOD_REGISTRY);
  } catch (error) {
    await unlink(temporary);
    throw error;
  }
  console.log('변경 문서 수정일 기록 ' + pages.length + '건. 다시 빌드한 뒤 사이트맵을 검수하세요.');
}

async function main() {
  const { values } = parseArgs({ options: {
    baseline: { type: 'string' }, current: { type: 'string' },
    'dry-run': { type: 'boolean' }, execute: { type: 'boolean' }, 'update-lastmod': { type: 'boolean' },
    engine: { type: 'string', default: 'shared' },
  } });
  const update = values['update-lastmod'];
  if (values.engine !== 'naver' && values.engine !== 'shared') throw new Error('--engine은 naver 또는 shared를 사용하세요.');
  if (!values.baseline || !values.current || [values.execute, values['dry-run'], update].filter(Boolean).length > 1) {
    throw new Error('--baseline과 --current를 지정하세요. --dry-run, --update-lastmod, --execute는 함께 사용할 수 없습니다.');
  }
  const [baseline, current] = await Promise.all([values.baseline, values.current].map(async file =>
    JSON.parse(await readFile(file, 'utf8')) as Report));
  const before = readPublicUrls(baseline);
  const after = readPublicUrls(current);
  const delta = [...after.keys()].filter(url => before.get(url)?.hash !== after.get(url)?.hash);
  const removed = [...before.keys()].filter(url => !after.has(url));
  const unrecorded = [];
  for (const [url, page] of after) {
    const previous = before.get(url);
    if (!previous) continue;
    const dateChange = Date.parse(page.lastmod) - Date.parse(previous.lastmod);
    if ((previous.hash === page.hash && dateChange !== 0) || dateChange < 0) {
      throw new Error('본문 변경과 일치하지 않는 수정일입니다. ' + page.path);
    }
    if (previous.hash !== page.hash && dateChange === 0) unrecorded.push(page);
  }
  console.log(JSON.stringify({
    mode: update ? 'update-lastmod' : values.execute ? 'execute' : 'dry-run',
    changed: delta, removed, lastmodNeedsUpdate: unrecorded.map(page => page.path),
  }, null, 2));
  if ((values.execute || update) && removed.length) {
    throw new Error('대표 주소가 제거된 변경은 이 명령의 범위에서 제외됩니다.');
  }
  if (update) {
    if (current.source === SITE) throw new Error('수정일을 기록하려면 로컬 빌드 보고서를 사용하세요.');
    await updateLastmod(unrecorded);
    return;
  }
  if (!values.execute || !delta.length) return;
  if (current.source !== SITE || unrecorded.length) {
    throw new Error('수정일이 반영된 운영 사이트를 검수한 뒤 제출하세요.');
  }
  const { key: declaredKey } = JSON.parse(await readFile('data/ops/indexnow.json', 'utf8')) as { key?: string };
  const key = process.env.INDEXNOW_KEY ?? declaredKey;
  if (!key || !/^[a-zA-Z0-9-]{8,128}$/u.test(key)) throw new Error('IndexNow 소유 확인 키가 필요합니다.');
  const keyLocation = SITE + '/' + key + '.txt';
  try {
    const proof = await fetch(keyLocation, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    if (!proof.ok || (await proof.text()).trim() !== key) throw new Error();
  } catch {
    throw new Error('운영 루트의 IndexNow 소유 확인 파일을 읽을 수 없습니다.');
  }
  for (let start = 0; start < delta.length; start += 10000) {
    const urlList = delta.slice(start, start + 10000);
    const response = await fetch(endpoints[values.engine], {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ host: new URL(SITE).hostname, key, keyLocation, urlList }),
      signal: AbortSignal.timeout(20000),
    });
    await response.body?.cancel();
    console.log('IndexNow ' + values.engine + ' HTTP ' + response.status + ' / URL ' + urlList.length);
    if (response.status !== 200 && response.status !== 202) {
      throw new Error('IndexNow가 변경 URL 배치를 접수하지 않았습니다.');
    }
  }
}

main().catch((error: Error) => {
  console.error('[seo-sync-indexnow]', error.message);
  process.exitCode = 1;
});
