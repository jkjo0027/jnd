import assert from 'node:assert/strict';
import { test } from 'node:test';

const base = process.env.TEST_BASE || 'http://127.0.0.1:3000';
const site = 'https://jndsystem.kr';
const read = path => fetch(new URL(path, base), { redirect: 'manual' });
const running = await read('/sitemap.xml').then(() => true, () => false);
const locations = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const pages = xml => [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, body]) => {
  const [url] = locations(body);
  const lastmod = body.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  assert.ok(url.startsWith(site + '/'));
  assert.ok(Number.isFinite(Date.parse(lastmod)));
  return [url, lastmod];
});

test('the sitemap index discovers each published URL once with its original lastmod', { skip: !running && '서버 미기동(TEST_BASE)' }, async () => {
  const expectedNames = ['services', 'areas', 'cases', 'guides', 'equipment'];
  const [index, aggregate, robots] = await Promise.all([read('/sitemap-index.xml'), read('/sitemap.xml'), read('/robots.txt')]);
  for (const response of [index, aggregate, robots]) assert.equal(response.status, 200);

  const xml = await index.text();
  assert.match(xml, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.deepEqual(locations(xml), expectedNames.map(name => `${site}/sitemap-${name}.xml`));
  assert.match(await robots.text(), /Sitemap: https:\/\/jndsystem\.kr\/sitemap-index\.xml/);

  const results = await Promise.all(locations(xml).map(async location => {
    const response = await read(new URL(location).pathname);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/xml/);
    const body = await response.text();
    assert.match(body, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    return pages(body);
  }));
  const combined = results.flat();
  assert.equal(new Set(combined.map(([url]) => url)).size, combined.length);
  assert.deepEqual(combined.toSorted(), pages(await aggregate.text()).toSorted());
  assert.ok(results[expectedNames.indexOf('areas')].some(([url]) => decodeURI(url) === site + '/용인/'));
});
