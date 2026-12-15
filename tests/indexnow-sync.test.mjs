import { test } from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../netlify/lib/bing-receipt-20261205.json' with { type: 'json' };
import { includePublishedPages, syncIndexNow } from '../netlify/lib/indexnow-sync.mjs';

const site = 'https://jndsystem.kr';
const yen = site + '/%EC%97%B0%EC%B2%9C/';
const old = site + '/old/';
const fixtureKey = 'fixture-key';
const first = { deployId: '1'.repeat(24), fingerprintVersion: 2, pages: {
  [site + '/']: 'a'.repeat(64), [old]: 'b'.repeat(64),
} };
const second = { ...first, deployId: '2'.repeat(24), pages: {
  [site + '/']: 'a'.repeat(64), [yen]: 'c'.repeat(64),
} };

function fixture(initial = null, liveUrls = []) {
  let record = initial;
  let version = 0;
  const posts = [];
  const env = { now: Date.now(), deployId: first.deployId, http: 200, removalStatus: 308, proof: fixtureKey, unavailable: new Set() };
  const store = {
    async getWithMetadata() { return structuredClone(record); },
    async setJSON(_key, data, options) {
      if (options.onlyIfNew ? record !== null : record?.etag !== options.onlyIfMatch) return { modified: false };
      record = { data: structuredClone(data), etag: String(++version) };
      return { etag: record.etag, modified: true };
    },
  };
  const fetcher = async (url, options) => {
    if (url === site + '/jnd-indexnow-deploy.txt') return new Response(env.deployId);
    if (url === site + '/stale-env-key.txt') return new Response('missing', { status: 404 });
    if (url === site + '/' + fixtureKey + '.txt') return new Response(env.proof);
    if (options.method === 'HEAD' && env.unavailable.has(url)) return new Response(null, { status: 503 });
    if (url === old && options.method === 'HEAD') return new Response(null, { status: env.removalStatus });
    if ((url === yen || liveUrls.includes(url)) && options.method === 'HEAD') return new Response(null, { headers: { 'content-type': 'text/html' } });
    assert.equal(url, 'https://searchadvisor.naver.com/indexnow');
    assert.equal(options.method, 'POST');
    const body = JSON.parse(options.body);
    assert.equal(body.host, 'jndsystem.kr');
    assert.equal(body.key, fixtureKey);
    posts.push(body.urlList);
    return new Response(null, { status: env.http });
  };
  return { env, posts, run: (snapshot, key = fixtureKey) => syncIndexNow({ snapshot, store, key, publicKey: fixtureKey, fetcher, now: () => env.now }) };
}

test('uses the published root proof when the configured key is stale, and sends each change once', async () => {
  const f = fixture();
  await f.run(first);
  f.env.deployId = second.deployId;
  f.env.proof = 'different file contents';
  await assert.rejects(f.run(second, 'stale-env-key'), /ownership file/);
  assert.deepEqual(f.posts, []);
  f.env.proof = fixtureKey;
  assert.equal((await f.run(second, 'stale-env-key')).status, 'accepted');
  assert.equal((await f.run(second, 'stale-env-key')).status, 'unchanged');
  assert.deepEqual(f.posts, [[yen, old].sort()]);
});

test('IndexNow activates without resubmitting the live inventory and ignores an unpublished deploy', async () => {
  const f = fixture();
  assert.equal((await f.run(second)).status, 'not-published');
  assert.equal((await f.run(first)).status, 'baseline-initialized');
  assert.equal((await f.run(first)).status, 'unchanged');
  assert.deepEqual(f.posts, []);
});

test('IndexNow gives a new URL a slot ahead of a full batch of updates', async () => {
  const updated = Array.from({ length: 200 }, (_, i) => site + '/a-' + i + '/');
  const original = { ...first, pages: Object.fromEntries(updated.map(url => [url, 'a'.repeat(64)])) };
  const f = fixture(null, updated);
  await f.run(original);
  f.env.deployId = second.deployId;
  const current = { ...second, pages: { ...Object.fromEntries(updated.map(url => [url, 'b'.repeat(64)])), [yen]: 'c'.repeat(64) } };
  assert.equal((await f.run(current)).pending, 1);
  assert.equal(f.posts[0].length, 200);
  assert(f.posts[0].includes(yen));
  assert.equal((await f.run(current)).submitted, 1);
  assert(!f.posts[1].includes(yen));
});

test('IndexNow posts new and verified moved URLs once across concurrent scheduled invocations', async () => {
  const f = fixture();
  await f.run(first);
  f.env.deployId = second.deployId;
  await Promise.all([f.run(second), f.run(second)]);
  assert.deepEqual(f.posts, [[yen, old].sort()]);
  assert.equal((await f.run(second)).status, 'unchanged');
});

test('IndexNow checks URLs after a full batch of temporarily unavailable new URLs', async () => {
  const updated = site + '/a-published/';
  const pages = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [site + '/b-new-' + i + '/', 'b'.repeat(64)]));
  const f = fixture(null, [updated, ...Object.keys(pages)]);
  const prior = { ...first, pages: { [updated]: 'a'.repeat(64) } };
  await f.run(prior);
  f.env.deployId = second.deployId;
  f.env.unavailable = new Set(Object.keys(pages));
  const current = { ...second, pages: { ...pages, [updated]: 'c'.repeat(64) } };
  assert.equal((await f.run(current)).status, 'awaiting-live-urls');
  assert.equal((await f.run(current)).submitted, 1);
  assert.deepEqual(f.posts, [[updated]]);
  f.env.unavailable.clear();
  assert.equal((await f.run(current)).submitted, 200);
  assert.equal((await f.run(current)).status, 'unchanged');
});

test('IndexNow keeps failed POSTs and unverified removals pending across calls', async () => {
  const f = fixture();
  await f.run(first);
  Object.assign(f.env, { deployId: second.deployId, http: 503, removalStatus: 200 });
  await assert.rejects(f.run(second), /IndexNow response 503/);
  f.env.http = 202;
  assert.equal((await f.run(second)).status, 'waiting');
  f.env.now += 180_000;
  const updated = await f.run(second);
  assert.equal(updated.submitted, 1);
  assert.equal(updated.pending, 1);
  assert.equal((await f.run(second)).status, 'awaiting-live-urls');
  f.env.removalStatus = 404;
  assert.equal((await f.run(second)).submitted, 1);
  assert.deepEqual(f.posts, [[yen], [yen], [old]]);
});

test('IndexNow detects published CMS changes and ignores private or metadata-only changes', () => {
  const page = { path: '/guides/gd-cms/', title: '공개 글', body: '본문', status: 'published' };
  const url = site + page.path;
  const before = includePublishedPages(first, { page, draft: { ...page, path: '/guides/gd-draft/', status: 'draft' } });
  assert.ok(before.pages[url]);
  assert.equal(before.pages[site + '/guides/gd-draft/'], undefined);
  assert.equal(includePublishedPages(first, { page: { ...page, updatedBy: 'editor', version: 4 } }).pages[url], before.pages[url]);
  assert.notEqual(includePublishedPages(first, { page: { ...page, body: '수정 본문' } }).pages[url], before.pages[url]);
  assert.equal(includePublishedPages(first, {}).pages[url], undefined);
});

test('reconciles all 87 direct receipts without a POST, then submits only later changes', async () => {
  assert.equal(Object.keys(receipt.pages).length, 87);
  const pages = { ...receipt.pages, ...first.pages };
  const snapshot = { ...first, pages };
  const f = fixture({ data: { pages: first.pages, fingerprintVersion: receipt.fingerprintVersion }, etag: '0' });
  const runs = await Promise.all([f.run(snapshot), f.run(snapshot)]);
  assert.ok(runs.some(result => result.status === 'direct-receipts-applied' && result.matched === 87));
  assert.equal((await f.run(snapshot)).status, 'unchanged');
  assert.deepEqual(f.posts, []);
  const other = { ...snapshot, pages: { ...pages, [yen]: 'd'.repeat(64) } };
  await f.run(other);
  assert.deepEqual(f.posts, [[yen]]);
});
