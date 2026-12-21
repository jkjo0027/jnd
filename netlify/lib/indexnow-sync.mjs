import { createHash } from 'node:crypto';
import bingReceipt from './bing-receipt-20261205.json' with { type: 'json' };
import officialLocalities from '../../src/content/priority-localities.json' with { type: 'json' };

const site = 'https://jndsystem.kr';
const marker = site + '/jnd-indexnow-deploy.txt';
const endpoint = 'https://searchadvisor.naver.com/indexnow';
const checkpoint = 'published-content';
const batchSize = 200;
const receiptId = 'bing-direct-20261205';

function priorityCasePaths(page) {
  const location = page.caseArea ?? page.hub ?? '';
  const text = `${page.title} ${page.fields?.place ?? ''}`.normalize('NFC');
  const city = Object.keys(officialLocalities.cities).find(name => location.startsWith(`/${name}/`) || location.startsWith(`/areas/coverage/${name}시/`))
    ?? Object.keys(officialLocalities.cities).find(name => new RegExp(`(?:^|[^가-힣])${name}(?:특례시|시|자동문|[^가-힣]|$)`, 'u').test(text));
  if (!city) return [];
  const places = officialLocalities.cities[city];
  const explicit = location.startsWith(`/${city}/`) ? location.split('/')[2] : undefined;
  const candidates = explicit && places[explicit] ? [explicit] : Object.keys(places).filter(name => new RegExp(`(?:^|[^가-힣])${name}(?=[^가-힣]|자동문|$)`, 'u').test(text));
  const paths = [`/${city}/`];
  if (candidates.length !== 1) return paths;
  const name = candidates[0], place = places[name];
  paths.push(`/${city}/${name}/`);
  if (place.gu) paths.push(`/${city}/${place.gu}/`, `/areas/coverage/${city}시/${place.gu}/`);
  if (place.admins.length === 1 && name !== place.admins[0]) paths.push(`/${city}/${place.admins[0]}/`);
  return paths;
}

export function includePublishedPages(snapshot, entries) {
  const pages = { ...snapshot.pages };
  const affected = new Map();
  const authoredCases = [];
  for (const page of Object.values(entries)) {
    if (!['published', 'publishing', 'error'].includes(page.status) ||
        !/^\/(?:cases|guides|services|areas)\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/$/u.test(page.path)) continue;
    const url = site + page.path;
    if (Object.hasOwn(pages, url)) continue;
    const { type, title, summary, body, seoTitle, seoDesc, hub, related, photos, showMeta, publishedAt, caseArea, caseKind } = page;
    const fields = Object.entries(page.fields ?? {}).sort(([a], [b]) => a.localeCompare(b));
    pages[url] = createHash('sha256').update(JSON.stringify({
      type, title, summary, body, seoTitle, seoDesc, hub, related, fields, photos, showMeta, publishedAt, caseArea, caseKind,
      ...(type === 'case' ? { publicCaseRevision: '2026-12-21-regional-service-links' } : {}),
    })).digest('hex');
    if (type === 'case') authoredCases.push({ url, at: page.createdAt || publishedAt || '' });
    const city = [caseArea, title, page.fields?.place].filter(Boolean).join(' ').match(/(?:^|[^가-힣])(평택|동탄|수원|용인)(?:특례시|시|구|자동문|[^가-힣]|$)/u)?.[1];
    const cityPath = city === '동탄' ? '/화성/동탄/' : city ? '/' + city + '/' : null;
    const source = `${title} ${page.fields?.act ?? ''}`;
    const kind = caseKind ?? (/신규\s*설치|신설|자동문으로\s*교체/u.test(title) ? 'install' : /수리|고장|점검|오작동|정비/u.test(title) ? 'repair' : /설치/u.test(title) ? 'install' : 'repair');
    const parts = [['sensor', /센서|감지|안전빔/u], ['switch', /무선터치|스위치|누름버튼|수신기/u], ['keypad', /번호키|카드리더기|리더기|출입통제/u], ['motor', /모터|컨트롤(?:러)?|제어기|오퍼레이터|구동기/u]];
    const services = [kind, ...parts.filter(([, pattern]) => pattern.test(source)).map(([id]) => id)].map(id => `/services/${id}/`);
    const relatedPaths = new Set([hub, caseArea, ...(type === 'case' ? ['/', '/cases/', cityPath, ...services, ...priorityCasePaths(page)] : [])]);
    for (const path of relatedPaths) {
      if (!path?.startsWith('/') || !Object.hasOwn(snapshot.pages, site + encodeURI(path))) continue;
      const target = site + encodeURI(path);
      const key = url + '|' + pages[url];
      affected.set(target, [...(affected.get(target) ?? []), key]);
    }
  }
  for (const [url, fingerprints] of affected) {
    pages[url] = createHash('sha256').update(JSON.stringify([pages[url], fingerprints.sort()])).digest('hex');
  }
  const priority = snapshot.priority && [...new Set([
    ...authoredCases.sort((a, b) => b.at.localeCompare(a.at) || b.url.localeCompare(a.url)).map(row => row.url),
    ...snapshot.priority,
  ])];
  return { ...snapshot, pages, priority };
}

function validPages(pages) {
  return pages && typeof pages === 'object' && !Array.isArray(pages) &&
    Object.keys(pages).length > 0 && Object.entries(pages).every(([path, hash]) => {
      if (!URL.canParse(path)) return false;
      const url = new URL(path);
      return url.origin === site && !url.search && !url.hash && url.href === path && /^[a-f\d]{64}$/u.test(hash);
    });
}

async function matchesProduction(snapshot, fetcher) {
  const response = await fetcher(marker, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(4000) });
  return response.ok && (await response.text()).trim() === snapshot.deployId;
}

async function liveCandidates(urls, currentPages, fetcher) {
  const signal = AbortSignal.timeout(14000);
  const ready = [];
  let index = 0;
  await Promise.all(Array.from({ length: Math.min(urls.length, 12) }, async () => {
    while (!signal.aborted && index < urls.length) {
      const url = urls[index++];
      try {
        const res = await fetcher(url, {
          method: 'HEAD', redirect: 'manual', signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
        });
        const publicDocument = res.status === 200 && /text\/html/i.test(res.headers.get('content-type') ?? '') &&
          !/\b(?:noindex|none)\b/iu.test(res.headers.get('x-robots-tag') ?? '');
        const retired = [301, 308, 404, 410].includes(res.status);
        if (Object.hasOwn(currentPages, url) ? publicDocument : retired) ready.push(url);
      } catch { /* An unavailable page stays pending for the next run. */ }
    }
  }));
  return ready.sort();
}

async function verifyRootKey(keys, request) {
  for (const key of new Set(keys)) {
    if (!/^[A-Za-z0-9-]{8,128}$/u.test(key ?? '')) continue;
    const keyLocation = site + '/' + key + '.txt';
    const proof = await request(keyLocation, { redirect: 'error', signal: AbortSignal.timeout(4000) });
    if (proof.ok && (await proof.text()).trim() === key) return { key, keyLocation };
  }
  throw new Error('Live IndexNow ownership file is unavailable.');
}

export async function syncIndexNow({ snapshot, store, key, publicKey, fetcher = fetch, now = Date.now }) {
  if (!/^[a-f\d]{24}$/u.test(snapshot.deployId) || !validPages(snapshot.pages)) return { status: 'inactive' };
  const deadline = AbortSignal.timeout(22000);
  const request = (url, options) => fetcher(url, {
    ...options, signal: AbortSignal.any([deadline, options.signal]),
  });
  if (!await matchesProduction(snapshot, request)) return { status: 'not-published' };

  const saved = await store.getWithMetadata(checkpoint, { type: 'json' });
  if (!saved) {
    const result = await store.setJSON(checkpoint, {
      pages: snapshot.pages, fingerprintVersion: snapshot.fingerprintVersion, appliedReceipt: receiptId,
    }, { onlyIfNew: true });
    return { status: result.modified ? 'baseline-initialized' : 'busy', submitted: 0 };
  }

  const previous = saved.data;
  if (previous.fingerprintVersion !== snapshot.fingerprintVersion || !validPages(previous.pages)) {
    throw new Error('IndexNow snapshot version differs from its checkpoint. Review the last published baseline.');
  }
  if (previous.lockUntil > now() || previous.retryAt > now()) return { status: 'waiting' };
  // Reconcile the Bing receipts once, under the same optimistic lock as a send.
  // A later content change, removal, or restoration must still be announced.
  if (previous.appliedReceipt !== receiptId && snapshot.fingerprintVersion === bingReceipt.fingerprintVersion) {
    const pages = { ...previous.pages };
    let matched = 0;
    for (const [url, hash] of Object.entries(bingReceipt.pages)) {
      if (snapshot.pages[url] === hash) {
        pages[url] = hash;
        matched++;
      }
    }
    const result = await store.setJSON(checkpoint, {
      ...previous, pages, appliedReceipt: receiptId,
    }, { onlyIfMatch: saved.etag });
    return { status: result.modified ? 'direct-receipts-applied' : 'busy', matched, submitted: 0 };
  }
  const changed = Object.keys(snapshot.pages).filter(url => previous.pages[url] !== snapshot.pages[url]).sort();
  const removed = Object.keys(previous.pages).filter(url => !Object.hasOwn(snapshot.pages, url)).sort();
  // Announce new and retired URLs before existing pages that only changed their images.
  const added = changed.filter(url => !Object.hasOwn(previous.pages, url));
  const updated = changed.filter(url => Object.hasOwn(previous.pages, url));
  const ranks = new Map((snapshot.priority ?? []).map((url, rank) => [url, rank]));
  const comparePriority = (a, b) => (ranks.get(a) ?? ranks.size) - (ranks.get(b) ?? ranks.size);
  const pending = [...removed, ...added, ...updated].sort(comparePriority);
  if (!pending.length) return { status: 'unchanged', submitted: 0 };

  const lock = await store.setJSON(checkpoint, { ...previous, lockUntil: now() + 120000 }, { onlyIfMatch: saved.etag });
  if (!lock.modified) return { status: 'busy' };

  let acknowledged = previous.pages;
  let retryAt = 0;
  const receipts = { ...previous.receipts };
  let nextProbe = previous.nextProbe;
  try {
    const ownership = await verifyRootKey([key, publicKey], request);
    const start = nextProbe?.deployId === snapshot.deployId ? Math.max(0, pending.indexOf(nextProbe.url)) : 0;
    const end = start + batchSize;
    const batch = pending.slice(start, end);
    const urls = (await liveCandidates(batch, snapshot.pages, request)).sort(comparePriority);
    // If any live checks fail, give the following group a turn on the next run.
    nextProbe = urls.length < batch.length && end < pending.length
      ? { deployId: snapshot.deployId, url: pending[end] }
      : null;
    if (!urls.length) return { status: 'awaiting-live-urls', pending: pending.length };
    if (!await matchesProduction(snapshot, request)) return { status: 'superseded', submitted: 0 };
    const result = await request(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: 'jndsystem.kr', ...ownership, urlList: urls }),
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
    });
    await result.body?.cancel();
    if (result.status !== 200 && result.status !== 202) {
      const wait = result.headers.get('retry-after');
      if (wait) retryAt = /^\d+$/u.test(wait) ? now() + Number(wait) * 1000 : Date.parse(wait) || 0;
      if (!retryAt) retryAt = now() + Math.min(60 * 60_000, 60_000 * 2 ** ((previous.failures ?? 0) + 1));
      throw new Error('IndexNow response ' + result.status + '. URL changes are still pending.');
    }
    acknowledged = { ...previous.pages };
    for (const url of urls) {
      receipts[url] = { http: result.status, at: new Date(now()).toISOString() };
      if (Object.hasOwn(snapshot.pages, url)) acknowledged[url] = snapshot.pages[url];
      else delete acknowledged[url];
    }
    return { status: 'accepted', http: result.status, submitted: urls.length, pending: pending.length - urls.length };
  } finally {
    const completed = await store.setJSON(checkpoint, {
      ...previous, pages: acknowledged, lockUntil: 0, retryAt, nextProbe, receipts: Object.fromEntries(Object.entries(receipts).slice(-500)), failures: retryAt ? (previous.failures ?? 0) + 1 : 0,
    }, { onlyIfMatch: lock.etag });
    if (!completed.modified) throw new Error('IndexNow checkpoint changed before the run could save its result.');
  }
}
