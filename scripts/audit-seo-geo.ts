import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { encodePathname, normalizePathname as pagePath } from '../src/lib/url-path.ts';
import { fingerprint, FINGERPRINT_VERSION } from './search-fingerprint.ts';
import { seoShingles } from '../src/lib/seo-quality-gate.ts';

type Element = {
  text: string;
  structuredText: string;
  rawText: string;
  tagName: string;
  querySelector(selector: string): Element | null;
  querySelectorAll(selector: string): Element[];
  getAttribute(name: string): string | undefined;
  remove(): void;
};
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser') as {
  parse(html: string): Element;
};
const SITE = 'https://jndsystem.kr';
const DETAIL = new Set(['region-service', 'local-area', 'case', 'equipment', 'guide', 'handbook', 'part']);
const MAX_WORKERS = 8;

type Document = { status: number; body: string; type: string; robots: string; location?: string; vary?: string; cacheStatus?: string; cacheControl?: string; ttfbMs?: number };
type RegistryEntry = { pageId: string; path: string; type: string; contentStatus: string; indexEligibility: boolean; indexPolicy: string };
type Page = {
  path: string; group: string; status: number; title: string; h1: string; description: string; canonical: string; noindex: boolean;
  textLength: number; koreanCharCount: number; summaryLength: number | null; structuredData: boolean; links: string[]; allLinks: string[]; hash: string;
  lastmod: string | null; inbound: number; text: string; contentType: string; vary?: string; cacheStatus?: string;
  cacheControl?: string; ttfbMs?: number;
};
type Finding = { level: 'error' | 'review'; rule: string; path: string; detail?: string };
type Json = Record<string, unknown>;

function normalize(value: string) {
  return value.normalize('NFC').replace(/\s+/gu, ' ').trim();
}

function object(value: unknown): value is Json {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function jsonNodes(value: unknown): Json[] {
  if (Array.isArray(value)) return value.flatMap(jsonNodes);
  if (!object(value)) return [];
  return [value, ...Object.values(value).flatMap(jsonNodes)];
}

function types(node: Json): string[] {
  return (Array.isArray(node['@type']) ? node['@type'] : [node['@type']])
    .filter((type): type is string => typeof type === 'string');
}

function urlOnSite(href: string, from: string): URL | null {
  try {
    const url = new URL(href, new URL(from, SITE));
    return url.origin === SITE ? url : null;
  } catch {
    return null;
  }
}

function internalLinks(element: Element | null, from: string, includeQuery = false) {
  const links = new Set<string>();
  for (const link of element?.querySelectorAll('a[href]') ?? []) {
    const href = link.getAttribute('href') ?? '';
    if (!href || href.startsWith('#')) continue;
    const url = urlOnSite(href, from);
    if (url) links.add(includeQuery ? encodePathname(url.pathname) + url.search + url.hash : pagePath(url.pathname));
  }
  return [...links].sort();
}

function imagesIn(element: Element | null, from: string) {
  return (element?.querySelectorAll('img[src]') ?? []).flatMap(image => {
    const source = image.getAttribute('src') ?? '';
    if (!source.trim()) return [];
    try {
      const url = new URL(source, new URL(from, SITE));
      if (!['http:', 'https:'].includes(url.protocol)) return [];
      const src = (url.origin === SITE ? '' : url.origin) + encodePathname(url.pathname) + url.search;
      return [{ src, alt: normalize(image.getAttribute('alt') ?? '') }];
    } catch {
      return [];
    }
  });
}

async function mapLimit<T, R>(values: T[], fn: (value: T) => Promise<R>): Promise<R[]> {
  const output: R[] = [];
  let position = 0;
  await Promise.all(Array.from({ length: Math.min(values.length, MAX_WORKERS) }, async () => {
    while (position < values.length) {
      const at = position++;
      output[at] = await fn(values[at]);
    }
  }));
  return output;
}

async function filesUnder(dir: string): Promise<string[]> {
  const items = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(items.map(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : Promise.resolve(entry.isFile() ? [path] : []);
  }));
  return nested.flat();
}

async function readDirectory(dir: string) {
  const files = new Map<string, string>();
  for (const file of await filesUnder(dir)) {
    const key = '/' + relative(dir, file).split(sep).join('/');
    files.set(pagePath(key), file);
    if (key.endsWith('/index.html')) files.set(pagePath(key.slice(0, -'index.html'.length)), file);
    else if (key.endsWith('.html') && !/^\/(?:404|500|_not-found)\.html$/u.test(key)) {
      files.set(pagePath(key.slice(0, -5) + '/'), file);
    }
  }
  return files;
}

function similarPairs(pages: Page[], nearest: Record<string, { path: string; score: number }>) {
  const groups = [
    { name: 'region', pages: pages.filter(page => ['region-service', 'local-area'].includes(page.group)) },
    { name: 'equipment', pages: pages.filter(page => page.group === 'equipment') },
  ];
  return groups.flatMap(group => {
    const entries = group.pages.map(p => ({ path: p.path, shingles: seoShingles(p.text) }));
    const pairs: { group: string; first: string; second: string; jaccard: number }[] = [];
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const first = entries[i], second = entries[j];
        const [small, large] = first.shingles.size < second.shingles.size
          ? [first.shingles, second.shingles] : [second.shingles, first.shingles];
        if (!large.size) continue;
        let intersection = 0;
        for (const value of small) if (large.has(value)) intersection++;
        const score = intersection / (small.size + large.size - intersection);
        if (score > (nearest[first.path]?.score ?? -1)) nearest[first.path] = { path: second.path, score };
        if (score > (nearest[second.path]?.score ?? -1)) nearest[second.path] = { path: first.path, score };
        if (score > 0.30) pairs.push({ group: group.name, first: first.path, second: second.path, jaccard: score });
      }
    }
    return pairs;
  }).sort((a, b) => b.jaccard - a.jaccard);
}

async function main() {
  const { values } = parseArgs({ options: {
    base: { type: 'string' }, dir: { type: 'string' }, out: { type: 'string' },
    baseline: { type: 'string' }, strict: { type: 'boolean' },
    production: { type: 'boolean' }, 'require-graph': { type: 'boolean' },
    yeti: { type: 'boolean' }, 'expect-content': { type: 'string' },
  } });
  if ([values.base, values.dir, values.production].filter(Boolean).length > 1) {
    throw new Error('--base, --dir, --production 중 하나만 지정하세요.');
  }
  if (values.dir && values.yeti) throw new Error('--yeti는 HTTP 응답 검수에서 사용하세요.');
  const base = new URL(values.production ? SITE : values.base ?? 'http://127.0.0.1:3000');
  if (values.base && (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || base.protocol !== 'http:')) {
    throw new Error('--base는 로컬 HTTP 빌드 주소만 지원합니다.');
  }
  const files = values.dir ? await readDirectory(resolve(values.dir)) : null;
  const cache = new Map<string, Promise<Document>>();
  const load = (p: string): Promise<Document> => {
    if (!cache.has(p)) cache.set(p, (async () => {
      if (files) {
        const file = files.get(p);
        return file ? { status: 200, type: file.endsWith('.html') ? 'text/html' : '', robots: '', body: await readFile(file, 'utf8') }
          : { status: 404, type: '', robots: '', body: '' };
      }
      try {
        const started = performance.now();
        const response = await fetch(new URL(p, base), {
          redirect: 'manual', signal: AbortSignal.timeout(20000),
          ...(values.yeti ? { headers: { 'User-Agent': 'Yeti/1.1', Accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' } } : {}),
        });
        const ttfbMs = Math.round(performance.now() - started);
        const type = response.headers.get('content-type') ?? '';
        const readable = /(?:html|xml)/i.test(type);
        const body = readable ? await response.text() : '';
        if (!readable) await response.body?.cancel();
        return { status: response.status, type, body, robots: response.headers.get('x-robots-tag') ?? '', ttfbMs,
          vary: response.headers.get('netlify-vary') ?? response.headers.get('vary') ?? undefined,
          cacheStatus: response.headers.get('cache-status') ?? undefined,
          cacheControl: response.headers.get('cache-control') ?? undefined,
          location: response.headers.get('location') ?? undefined };
      } catch {
        return { status: 0, type: '', robots: '', body: '' };
      }
    })());
    return cache.get(p)!;
  };

  const { records } = JSON.parse(await readFile('data/registry/publication-ledger.json', 'utf8')) as { records: RegistryEntry[] };
  const lastmods = JSON.parse(await readFile('data/registry/content-lastmod.json', 'utf8')) as Record<string, string>;
  const registry = new Map(records.map(record => [pagePath(record.path), record]));
  const expected = new Set(records.filter(record => record.contentStatus === 'PUBLISHED' &&
    record.indexEligibility && record.indexPolicy === 'index').map(record => pagePath(record.path)));
  const findings: Finding[] = [];
  const add = (level: Finding['level'], rule: string, path: string, detail?: string) => findings.push({ level, rule, path, detail });
  const sitemap = await load('/sitemap.xml');
  if (sitemap.status !== 200) throw new Error('사이트맵을 읽을 수 없습니다. HTTP ' + sitemap.status);
  const sitemapEntries = new Map<string, string | null>();
  for (const entry of parse(sitemap.body).querySelectorAll('url')) {
    const loc = entry.querySelector('loc')?.text ?? '';
    const url = urlOnSite(loc, '/');
    if (!url || !loc.startsWith(SITE + '/') || url.search || url.hash) {
      add('error', 'sitemap-url', '/sitemap.xml', loc);
      continue;
    }
    const p = pagePath(url.pathname);
    if (loc !== SITE + encodePathname(url.pathname)) add('error', 'sitemap-encoding', p, loc);
    if (sitemapEntries.has(p)) add('error', 'sitemap-duplicate', p);
    const stamp = entry.querySelector('lastmod')?.text ?? null;
    sitemapEntries.set(p, stamp);
    if (!stamp || Number.isNaN(Date.parse(stamp))) add('error', 'lastmod-invalid', p, stamp ?? undefined);
    const known = registry.get(p);
    if (known && !expected.has(p)) add('error', 'sitemap-ineligible-registry', p);
    const saved = known && lastmods[known.pageId];
    if (saved && Date.parse(saved) !== Date.parse(stamp ?? '')) add('error', 'lastmod-registry-mismatch', p, stamp ?? undefined);
  }
  if (!sitemapEntries.size) add('error', 'sitemap-empty', '/sitemap.xml');
  for (const p of expected) if (!sitemapEntries.has(p)) add('error', 'sitemap-missing-registry', p);
  const distinctLastmods = new Set([...sitemapEntries.values()].filter(Boolean)).size;
  if (sitemapEntries.size > 1 && distinctLastmods === 1) add('review', 'lastmod-single-timestamp', '/sitemap.xml');

  const candidates = new Set([...sitemapEntries.keys(), ...expected]);
  if (files) {
    for (const key of files.keys()) if (key.endsWith('/') && !key.startsWith('/_next/')) candidates.add(key);
  }
  const readPages = await mapLimit([...candidates], async (p): Promise<Page | null> => {
    const document = await load(p);
    if (document.status !== 200 || !/html/iu.test(document.type)) {
      if (sitemapEntries.has(p) || expected.has(p)) add('error', 'not-html-200', p, String(document.status));
      return null;
    }
    const dom = parse(document.body);
    const head = dom.querySelector('head');
    const titleTags = head?.querySelectorAll('title') ?? [];
    const descriptions = head?.querySelectorAll('meta[name="description"]') ?? [];
    const canonicals = head?.querySelectorAll('link[rel="canonical"]') ?? [];
    const title = normalize(titleTags[0]?.text ?? '');
    const description = normalize(descriptions[0]?.getAttribute('content') ?? '');
    const canonical = canonicals[0]?.getAttribute('href') ?? '';
    const isPublic = sitemapEntries.has(p) || expected.has(p);
    const noindex = /\b(?:noindex|none)\b/iu.test(document.robots) ||
      (head?.querySelectorAll('meta[name]') ?? []).some(el =>
        /^(robots|googlebot|bingbot|yeti)$/iu.test(el.getAttribute('name') ?? '') &&
        /\b(?:noindex|none)\b/iu.test(el.getAttribute('content') ?? ''));
    if (!isPublic) {
      if (!noindex && !/^\/(?:admin|api|preview)(?:\/|$)/u.test(p)) add('error', 'indexable-html-outside-sitemap', p);
      return null;
    }
    if (titleTags.length !== 1 || !title) add('error', 'title-count', p, String(titleTags.length));
    if (descriptions.length !== 1 || !description) add('error', 'description-count', p, String(descriptions.length));
    const canonicalUrl = urlOnSite(canonical, p);
    if (canonicals.length !== 1 || !canonical.startsWith(SITE + '/') || !canonicalUrl ||
        canonicalUrl.search || canonicalUrl.hash || pagePath(canonicalUrl.pathname) !== p ||
        canonical !== SITE + encodePathname(canonicalUrl.pathname)) {
      add('error', 'canonical', p, canonical);
    }
    if (noindex) add('error', 'indexable-sitemap-noindex', p);
    if (title && (title.length < 25 || title.length > 42)) add('review', 'title-length', p, String(title.length));
    if (description && (description.length < 110 || description.length > 165)) add('review', 'description-length', p, String(description.length));

    const scripts = dom.querySelectorAll('script[type="application/ld+json"]');
    const nodes: Json[] = [];
    for (const script of scripts) {
      try {
        const graph: unknown = JSON.parse(script.rawText);
        nodes.push(...jsonNodes(graph));
        if (values['require-graph']) {
          const graphNodes = (object(graph) && Array.isArray(graph['@graph']) ? graph['@graph'] : []).filter(object);
          const count = (id: string, type: string) => graphNodes.filter(node => node['@id'] === id && types(node).includes(type)).length;
          const ids = graphNodes.map(node => node['@id']);
          if (count(SITE + '/#org', 'Organization') !== 1 || count(SITE + '/#website', 'WebSite') !== 1 ||
              count(canonical + '#webpage', 'WebPage') !== 1 || ids.some(id => typeof id !== 'string') ||
              new Set(ids).size !== ids.length ||
              (p !== '/' && count(canonical + '#breadcrumb', 'BreadcrumbList') !== 1)) {
            add('error', 'entity-graph', p);
          }
        }
      } catch {
        add('error', 'jsonld-parse', p);
      }
    }
    if (values['require-graph'] && scripts.length !== 1) add('error', 'entity-graph-count', p, String(scripts.length));
    const allLinks = internalLinks(dom, p);
    const main = dom.querySelector('main') ?? dom.querySelector('article');
    const h1s = main?.querySelectorAll('h1') ?? [];
    if (h1s.length !== 1 || !normalize(h1s[0]?.text ?? '')) add('error', 'h1-count', p, String(h1s.length));
    const relatedNavigation = main?.querySelectorAll('nav[data-related-content]') ?? [];
    const relatedLinks = relatedNavigation.flatMap(nav => internalLinks(nav, p));
    const relatedFingerprintLinks = relatedNavigation.flatMap(nav => internalLinks(nav, p, true));
    for (const node of main?.querySelectorAll('script,style,template,header,nav,footer,[data-seo-audit-ignore]') ?? []) node.remove();
    const text = normalize(main?.structuredText ?? '');
    const textLength = (text.match(/[\p{L}\p{N}]/gu) ?? []).length;
    const koreanCharCount = (text.match(/\p{Script=Hangul}/gu) ?? []).length;
    if (!textLength) add('error', 'main-empty', p);
    else if (koreanCharCount < 650) add('review', 'body-length', p, String(koreanCharCount));
    const elements = main?.querySelectorAll('h1,h2,p') ?? [];
    const h1 = elements.findIndex(el => el.tagName === 'H1');
    const firstQuestion = elements.findIndex(el => el.tagName === 'H2' && /\?$/u.test(el.text.trim()));
    const summaries = [h1, firstQuestion].filter(index => index >= 0)
      .map(index => elements[index + 1]?.tagName === 'P' ? normalize(elements[index + 1].text) : '');
    const summary = summaries.find(value => value.length >= 50 && value.length <= 160 && /[.!?。]$/u.test(value)) ?? summaries[0] ?? '';
    const summaryValid = summary.length >= 50 && summary.length <= 160 && /[.!?。]$/u.test(summary);
    const structuredData = !!main?.querySelector('table,dl');
    const group = registry.get(p)?.type ?? 'authored';
    if (DETAIL.has(group)) {
      if (!summaryValid) add('review', 'answer-first', p, String(summary.length));
      if (!structuredData) add('review', 'structured-content', p);
    }
    for (const node of nodes) {
      const nodeTypes = types(node);
      if (nodeTypes.some(type => ['Organization', 'LocalBusiness', 'HomeAndConstructionBusiness'].includes(type)) &&
          node['@id'] === SITE + '/#org' && ('telephone' in node || p === '/')) {
        if (typeof node.name !== 'string' || !node.name || typeof node.telephone !== 'string' || !node.telephone ||
            !Array.isArray(node.sameAs) || !node.sameAs.length ||
            !node.sameAs.every(url => typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:')) {
          add('review', 'entity-fields', p);
        }
      }
      if (!nodeTypes.includes('FAQPage')) continue;
      const pairs = Array.isArray(node.mainEntity) ? node.mainEntity : [node.mainEntity];
      if (pairs.length === 0) add('error', 'jsonld-faq-pair', p, 'empty mainEntity');
      for (const pair of pairs) {
        if (!object(pair) || !types(pair).includes('Question') || typeof pair.name !== 'string' || !pair.name.trim() ||
            !object(pair.acceptedAnswer) || !types(pair.acceptedAnswer).includes('Answer') ||
            typeof pair.acceptedAnswer.text !== 'string' || !pair.acceptedAnswer.text.trim()) {
          add('error', 'jsonld-faq-pair', p);
          continue;
        }
        const answer = normalize(parse(pair.acceptedAnswer.text).text);
        if (!text.includes(normalize(pair.name)) || !answer || !text.includes(answer)) {
          add('review', 'jsonld-faq-visible', p, pair.name);
        }
      }
    }
    if (p === '/' && !nodes.some(node => node['@id'] === SITE + '/#org' && typeof node.telephone === 'string')) {
      add('error', 'entity-root-missing', p);
    }
    const social = head?.querySelector('meta[property="og:image"]')?.getAttribute('content');
    const presentation = social?.includes('/images/serp/') ? {
      src: social, alt: JSON.stringify([
        ...['meta[property="og:site_name"]','meta[name="application-name"]','meta[name="apple-mobile-web-app-title"]'].map(selector => head?.querySelector(selector)?.getAttribute('content')),
        nodes.filter(node => types(node).includes('BreadcrumbList')).map(node => node.itemListElement),
      ]),
    } : undefined;
    const hash = fingerprint({ title, description, text, images: [...imagesIn(main, p), ...(presentation ? [presentation] : [])],
      links: [...new Set([...internalLinks(main, p, true), ...relatedFingerprintLinks])].sort() });
    return { path: p, status: document.status, group, title, h1: normalize(main?.querySelector('h1')?.text ?? ''), description, canonical, noindex, textLength, koreanCharCount,
      summaryLength: summary.length || null, structuredData,
      links: [...new Set([...internalLinks(main, p), ...relatedLinks])].sort(), allLinks, hash,
      lastmod: sitemapEntries.get(p) ?? null, inbound: 0, text, contentType: document.type,
      vary: document.vary, cacheStatus: document.cacheStatus, cacheControl: document.cacheControl, ttfbMs: document.ttfbMs };
  });

  const pages = readPages.filter((page): page is Page => page !== null).sort((a, b) => a.path.localeCompare(b.path, 'ko'));
  const pageMap = new Map(pages.map(page => [page.path, page]));
  const duplicateMaps = { title: new Map<string, string>(), description: new Map<string, string>(), h1: new Map<string, string>() };
  for (const page of pages) {
    for (const field of ['title', 'description', 'h1'] as const) {
      const value = page[field];
      if (!value) continue;
      const previous = duplicateMaps[field].get(value);
      if (previous) add('error', field + '-duplicate', page.path, previous);
      else duplicateMaps[field].set(value, page.path);
    }
    for (const href of page.links) {
      const linked = pageMap.get(href);
      if (linked && linked !== page) linked.inbound++;
    }
  }
  for (const page of pages) if (page.path !== '/' && page.inbound < 2) add('review', 'inbound-context-links', page.path, String(page.inbound));
  const homeDepth = new Map<string, number>();
  const home = pageMap.get('/');
  if (home) {
    const queue = [{ page: home, depth: 0 }];
    homeDepth.set('/', 0);
    for (let index = 0; index < queue.length; index++) {
      const { page, depth } = queue[index]!;
      for (const path of page.allLinks) {
        const target = pageMap.get(path);
        if (!target || homeDepth.has(path)) continue;
        homeDepth.set(path, depth + 1);
        queue.push({ page: target, depth: depth + 1 });
      }
    }
    for (const page of pages) {
      const depth = homeDepth.get(page.path);
      if (depth === undefined || depth > 3) add('review', 'home-click-depth', page.path, depth === undefined ? 'unreachable' : String(depth));
    }
  }

  const checkedLinks = new Map(await mapLimit([...new Set(pages.flatMap(page => page.allLinks))], async href => {
    let p = href;
    let status: number = 0;
    const seen = new Set<string>();
    for (let hop = 0; hop < 6; hop++) {
      if (seen.has(p)) return [href, -1] as const;
      seen.add(p);
      const document = await load(p);
      status = document.status;
      if (![301, 302, 303, 307, 308].includes(status)) return [href, status] as const;
      if (!document.location) return [href, -1] as const;
      const next = new URL(document.location, new URL(p, base));
      if (![SITE, base.origin].includes(next.origin)) return [href, status] as const;
      p = pagePath(next.pathname);
    }
    return [href, -1] as const;
  }));
  for (const page of pages) {
    for (const href of page.allLinks) {
      const status = checkedLinks.get(href);
      if (status !== undefined && (status <= 0 || status >= 400)) add('error', 'internal-link', page.path, href + ' (' + status + ')');
    }
  }

  const comparisonFile = values['expect-content'] ?? values.baseline;
  if (comparisonFile) {
    if (values.baseline && values['expect-content']) throw new Error('--baseline과 --expect-content는 따로 사용하세요.');
    const baseline = JSON.parse(await readFile(comparisonFile, 'utf8')) as { fingerprintVersion?: number; pages: Page[] };
    if (baseline.fingerprintVersion !== FINGERPRINT_VERSION) throw new Error('기준 보고서를 현재 감사 버전으로 다시 생성하세요.');
    const previous = new Map(baseline.pages.map(page => [page.path, page]));
    for (const page of pages) {
      const before = previous.get(page.path);
      if (values['expect-content']) {
        if (!before || page.hash !== before.hash || page.canonical !== before.canonical || page.lastmod !== before.lastmod) {
          add('error', 'expected-content-mismatch', page.path);
        }
        previous.delete(page.path);
        continue;
      }
      if (!before) continue;
      if (page.hash === before.hash && page.lastmod !== before.lastmod) add('error', 'lastmod-changed-without-content', page.path);
      if (page.hash !== before.hash && page.lastmod === before.lastmod) add('review', 'content-changed-without-lastmod', page.path);
    }
    if (values['expect-content']) for (const path of previous.keys()) add('error', 'expected-content-missing', path);
  }
  const nearest: Record<string, { path: string; score: number }> = {};
  const pairs = similarPairs(pages, nearest);
  findings.sort((a, b) => a.rule.localeCompare(b.rule) || a.path.localeCompare(b.path));
  const summary = {
    expected: expected.size, sitemap: sitemapEntries.size, scanned: pages.length, distinctLastmods,
    errors: findings.filter(finding => finding.level === 'error').length,
    editorialReviews: findings.filter(finding => finding.level === 'review').length,
    similarPairs: pairs.length,
  };
  const out = resolve(values.out ?? 'reports/seo-geo-audit-report.json');
  await mkdir(dirname(out), { recursive: true });
  const report = { source: values.dir ? resolve(values.dir) : base.origin, scannedAt: new Date().toISOString(),
    fingerprintVersion: FINGERPRINT_VERSION, userAgent: values.yeti ? 'Yeti/1.1' : 'default',
    summary, similarPairs: pairs, findings, pages: pages.map(page => ({
      ...page, text: undefined, nearest: nearest[page.path], homeClickDepth: homeDepth.get(page.path) ?? null,
    })) };
  await writeFile(out, JSON.stringify(report, null, 2) + '\n');
  console.table(summary);
  console.log(out);
  if (summary.errors || (values.strict && (summary.editorialReviews || summary.similarPairs))) process.exitCode = 1;
}

main().catch((error: Error) => {
  console.error('[seo-geo]', error.message);
  process.exitCode = 2;
});
