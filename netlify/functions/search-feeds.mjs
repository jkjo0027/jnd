import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import snapshot from '../lib/indexnow-build.json' with { type: 'json' };
import { checkFeeds, publishWebSub, request, site, submitBing, submitGoogle } from '../lib/search-submit.mjs';

const key = 'search-feeds-state-v1.json';

export default async function syncSearchFeeds() {
  if (!snapshot.pages) return;
  const marker = await request(site + '/jnd-indexnow-deploy.txt', { cache: 'no-store' }, 0);
  if (marker?.status !== 200 || (await marker.text()).trim() !== snapshot.deployId) return;
  const store = getStore({ name: 'jnd-cms-v1', consistency: 'strong' });
  const [content, latest] = await Promise.all([
    store.get('content-v1.json', { type: 'json' }), store.getWithMetadata(key, { type: 'json' }),
  ]);
  const published = Object.values(content?.published ?? {}).map(page => [page.path, page.updatedAt]).sort();
  const revision = createHash('sha256').update(JSON.stringify([snapshot.deployId, published])).digest('hex');
  const previous = latest?.data;
  const now = Date.now();
  if (previous?.lockUntil > now) return;
  const sameRevision = previous?.revision === revision;
  if (sameRevision && (previous.done || previous.retryAt > now)) return;
  const attempts = (sameRevision ? previous.attempts : 0) + 1;
  const priorReceipts = sameRevision ? previous.receipts : [];
  const lock = await store.setJSON(key, { revision, attempts, lockUntil: now + 60_000, receipts: priorReceipts },
    latest ? { onlyIfMatch: latest.etag } : { onlyIfNew: true });
  if (!lock.modified) return;
  let receipts = priorReceipts;
  let done = false;
  try {
    const feeds = await checkFeeds();
    if (feeds.some(feed => !feed.ok)) return;
    const accepted = new Set(priorReceipts.filter(row => row.status === 'accepted').flatMap(row =>
      row.targets.map(target => row.provider + '|' + target)));
    const sitemapPaths = ['/sitemap.xml', '/sitemap-priority-regions.xml'].filter(path =>
      !accepted.has('Google Sitemaps API|' + site + path));
    const bingPaths = ['/sitemap.xml', '/sitemap-priority-regions.xml', '/rss.xml'].filter(path =>
      !accepted.has('Bing Webmaster 피드|' + site + path));
    const [google, bing, hub] = await Promise.all([
      sitemapPaths.length ? submitGoogle({ sitemaps: sitemapPaths }) : [],
      bingPaths.length ? submitBing([], bingPaths) : [],
      accepted.has('WebSub|' + site + '/rss.xml') ? null : publishWebSub(),
    ]);
    const recent = [...google, ...bing, ...(hub ? [hub] : [])];
    receipts = [...priorReceipts, ...recent];
    done = !recent.some(row => row.status === 'failed' || row.message === '서비스 계정 인증 실패');
  } finally {
    const finished = done || attempts >= 3;
    await store.setJSON(key, { revision, attempts, receiptCount: receipts.length, receipts, done: finished,
      lockUntil: 0, retryAt: finished ? 0 : Date.now() + 60_000 * 2 ** attempts }, { onlyIfMatch: lock.etag });
  }
}

export const config = { schedule: '*/5 * * * *' };
