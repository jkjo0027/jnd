import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { encodePathname } from '../src/lib/url-path.ts';

const origin = 'https://jndsystem.kr';
const concurrency = 8;
const yeti = 'Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)';
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser') as {
  parse(html: string): {
    querySelectorAll(selector: string): { getAttribute(name: string): string | undefined }[];
  };
};

async function get(url: string, userAgent?: string) {
  const started = performance.now();
  const response = await fetch(url, {
    redirect: 'error',
    headers: userAgent ? { 'User-Agent': userAgent, Accept: 'text/html' } : undefined,
    signal: AbortSignal.timeout(25_000),
  });
  const ttfbMs = Math.round(performance.now() - started);
  return { response, ttfbMs, body: await response.text() };
}

async function inspect(url: string, userAgent?: string) {
  const { response, ttfbMs, body } = await get(url, userAgent);
  const dom = parse(body);
  const canonical = dom.querySelectorAll('head link[rel=canonical]');
  const descriptions = dom.querySelectorAll('head meta[name=description]');
  const robots = dom.querySelectorAll('head meta[name]').flatMap(meta =>
    /^(?:robots|yeti)$/iu.test(meta.getAttribute('name') ?? '') ? [meta.getAttribute('content') ?? ''] : []);
  const noindex = /\b(?:noindex|none)\b/iu.test([response.headers.get('x-robots-tag'), ...robots].join(' '));
  const valid = response.status === 200 && response.headers.get('content-type')?.includes('text/html') &&
    canonical.length === 1 && canonical[0].getAttribute('href') === url && descriptions.length === 1 &&
    !!descriptions[0].getAttribute('content') && !noindex;
  return {
    url, status: response.status, ttfbMs, valid: Boolean(valid), noindex,
    description: descriptions[0]?.getAttribute('content') ?? null,
    cacheStatus: response.headers.get('cache-status'),
    cacheControl: response.headers.get('cache-control'),
  };
}

async function inspectAll(urls: string[], userAgent?: string) {
  const results: Awaited<ReturnType<typeof inspect>>[] = [];
  for (let offset = 0; offset < urls.length; offset += concurrency) {
    results.push(...await Promise.all(urls.slice(offset, offset + concurrency).map(url => inspect(url, userAgent))));
  }
  return results;
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string', default: 'var/prewarm-cdn-report.json' } } });
  const sitemap = await get(origin + '/sitemap.xml');
  if (sitemap.response.status !== 200 || !sitemap.response.headers.get('content-type')?.includes('xml')) {
    throw new Error('운영 사이트맵 XML을 읽을 수 없습니다.');
  }
  const urls = Array.from(sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/gu), ([, raw]) => {
    const url = new URL(raw);
    if (url.origin !== origin || url.search || url.hash || raw !== origin + encodePathname(url.pathname)) {
      throw new Error('대표 주소 표기와 일치하지 않습니다. ' + raw);
    }
    return url.href;
  });
  const known = new Set(urls);
  const groups = JSON.parse(await readFile('data/seo/tier1-100-urls.json', 'utf8')) as { links: { path: string }[] }[];
  const tier = [...new Set(['/', '/services/b2b/', ...groups.flatMap(group => group.links.map(({ path }) =>
    origin + encodePathname(path)))].map(url => new URL(url, origin).href))];
  if (!urls.length || urls.length !== known.size || tier.some(url => !known.has(url))) {
    throw new Error('사이트맵이 비어 있거나 우선 검증할 대표 주소가 사이트맵에 없습니다.');
  }
  const startedAt = new Date().toISOString();
  const warm = await inspectAll(urls);
  const samples = await inspectAll(tier, yeti);
  const errors = [...warm, ...samples].filter(row => !row.valid);
  const out = resolve(values.out);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), warm, samples }, null, 2) + '\n');
  console.log(`공개 HTML ${warm.length}개, Yeti 헤더 검증 ${samples.length}개, 응답 오류 ${errors.length}건`);
  if (errors.length) process.exitCode = 1;
}

main().catch(error => {
  console.error('[prewarm-cdn]', error.message);
  process.exitCode = 1;
});
