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
  assert.deepEqual(locations(xml), [...expectedNames, 'priority-regions'].map(name => `${site}/sitemap-${name}.xml`));
  assert.match(await robots.text(), /Sitemap: https:\/\/jndsystem\.kr\/sitemap-index\.xml/);

  const results = await Promise.all(locations(xml).slice(0, expectedNames.length).map(async location => {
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
  const regional = await read('/sitemap-priority-regions.xml');
  assert.equal(regional.status, 200);
  const priority = await regional.text();
  assert.match(priority, /<image:image><image:loc>/u);
  const urls = pages(priority).map(([url]) => decodeURI(url));
  for (const path of ['/', '/평택/포승읍/', '/평택/장당동/', '/화성/여울동/', '/화성/동탄구-능동/', '/수원/매산로1가/', '/용인/양지읍/']) {
    assert.ok(urls.includes(site + path), path);
  }
  assert.ok(!urls.includes(site + '/화성/오산동/') && !urls.includes(site + '/용인/양지면/'));
  assert.ok(results[expectedNames.indexOf('areas')].some(([url]) => decodeURI(url) === site + '/용인/'));
});
