import { getStore } from '@netlify/blobs';
import snapshot from '../lib/indexnow-build.json' with { type: 'json' };
import { checkFeeds, checkPage, indexNow, publishWebSub, readPublicTargets, request, site, submitBing, submitGoogle } from '../lib/search-submit.mjs';

const key = 'search-priority-v1.json';
const nextPhase = { indexnow: 'bing', bing: 'feeds', feeds: 'done' };

async function processJob(job) {
  if (job.phase === 'verify') {
    const feeds = await checkFeeds();
    if (feeds.some(feed => !feed.ok)) {
      return { ...job, phase: 'done', errors: feeds.filter(feed => !feed.ok).map(feed => `${feed.path} HTTP ${feed.http}`) };
    }
    const entries = await readPublicTargets();
    const known = new Map(entries.map(entry => [entry.url, entry]));
    const targets = job.paths.length
      ? job.paths.map(path => known.get(new URL(path, site).href) ?? {
          url: new URL(path, site).href,
        })
      : entries;
    const selected = targets.slice(job.cursor, job.cursor + 16);
    const assets = new Map();
    const checks = await Promise.all(selected.map(target => checkPage(target, site, assets)));
    const cursor = job.cursor + checks.length;
    const ready = [...new Set([...job.ready, ...checks.filter(check => !check.errors.length).map(check => check.url)])];
    const phase = cursor < targets.length ? 'verify' : ready.length ? 'indexnow' : 'done';
    return { ...job, cursor, total: targets.length, ready, phase,
      blocked: [...job.blocked, ...checks.filter(check => check.errors.length).map(({ url, errors }) => ({ url, errors }))] };
  }

  const output = {
    indexnow: () => indexNow(job.ready).then(entry => [entry]),
    bing: () => submitBing(job.ready),
    feeds: () => Promise.all([submitGoogle(), publishWebSub()]).then(([google, hub]) => [...google, hub]),
  };
  const receipts = await output[job.phase]();
  const attempts = (job.attempts ?? 0) + 1;
  if (job.phase === 'indexnow' && receipts.some(entry => entry.status === 'failed') && attempts < 3) {
    return { ...job, receipts: [...job.receipts, ...receipts], attempts, retryAt: Date.now() + 60_000 * 2 ** attempts };
  }
  return { ...job, receipts: [...job.receipts, ...receipts], phase: nextPhase[job.phase], attempts: 0, retryAt: 0 };
}

export default async function prioritySearch() {
  if (!snapshot.pages) return;
  const store = getStore({ name: 'jnd-cms-v1', consistency: 'strong' });
  const previous = await store.getWithMetadata(key, { type: 'json' });
  const job = previous?.data?.job;
  const now = Date.now();
  if (!job || job.phase === 'done' || job.lockUntil > now || job.retryAt > now) return;
  const marker = await request(site + '/jnd-indexnow-deploy.txt', { cache: 'no-store' }, 0);
  if (marker?.status !== 200 || (await marker.text()).trim() !== snapshot.deployId) return;
  const lock = await store.setJSON(key, { job: { ...job, lockUntil: now + 60_000 } }, { onlyIfMatch: previous.etag });
  if (!lock.modified) return;
  let updated;
  try { updated = await processJob(job); }
  catch { updated = { ...job, phase: 'done', errors: ['운영 URL 검증 또는 제출을 완료하지 못했습니다. 다시 요청해 주세요.'] }; }
  await store.setJSON(key, { job: { ...updated, lockUntil: 0 } }, { onlyIfMatch: lock.etag });
}

export const config = { schedule: '*/2 * * * *' };
