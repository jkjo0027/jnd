import { createSign } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';
import proof from '../../data/ops/indexnow.json' with { type: 'json' };

const { parse } = htmlParser;
export const site = 'https://jndsystem.kr';
export const priorityPath = '/sitemap-priority-regions.xml';
export const feedPaths = ['/sitemap.xml', priorityPath, '/rss.xml'];
export const webSub = 'https://pubsubhubbub.appspot.com/';
const root = site + '/';
const googleTokenUrl = 'https://oauth2.googleapis.com/token';
const bingEndpoint = 'https://ssl.bing.com/webmaster/api.svc/json/';
const agents = ['Mozilla/5.0 (compatible; Yeti/1.1)', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Mozilla/5.0 (compatible; bingbot/2.0)'];
const unpack = source => source.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>');

function sameSite(value) {
  try {
    const url = new URL(value);
    return url.origin === site && !url.username && !url.password ? url : null;
  } catch { return null; }
}

export async function request(url, options = {}, retries = 1) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...options, redirect: 'manual', signal: AbortSignal.timeout(4500) });
      if (response.status < 500 || attempt >= retries) return response;
      await response.body?.cancel();
    } catch {
      if (attempt >= retries) return null;
    }
    await pause(250 * 2 ** attempt);
  }
}

const mapSite = (url, base) => base + url.pathname + url.search;
const open = (relative, base, options) => request(mapSite(new URL(relative, site), base), options, 0);

export async function readPublicTargets(base = site) {
  const response = await open(priorityPath, base);
  if (response?.status !== 200) throw new Error(`우선 지역 사이트맵 HTTP ${response?.status || 0}`);
  const xml = await response.text();
  const rows = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/gu)].flatMap(([, body]) => {
    const raw = body.match(/<loc>([^<]+)<\/loc>/u)?.[1];
    const url = raw && sameSite(unpack(raw));
    const lastmod = body.match(/<lastmod>([^<]+)<\/lastmod>/u)?.[1];
    if (!url || url.search || url.hash || !Number.isFinite(Date.parse(lastmod))) return [];
    const priority = body.match(/<!-- priority:([123]) region:(공통|동탄|용인|수원|평택) -->/u);
    if (!priority) return [];
    const image = body.match(/<image:loc>([^<]+)<\/image:loc>/u)?.[1];
    return [{ url: url.href, lastmod, region: priority[2], tier: Number(priority[1]), image: image ? unpack(image) : '' }];
  });
  if (!rows.length || new Set(rows.map(item => item.url)).size !== rows.length) {
    throw new Error('우선 지역 사이트맵 URL 구성을 확인해 주세요.');
  }
  return rows;
}

function meta(doc, attribute, name) {
  return doc.querySelector(`head meta[${attribute}="${name}"]`)?.getAttribute('content') ?? '';
}

export async function checkPage(target, base = site, assets = new Map()) {
  const url = sameSite(target.url);
  if (!url) return { ...target, errors: ['URL origin'] };
  const errors = (await Promise.all(agents.map(async userAgent => {
    const findings = [];
    const response = await open(url.href, base, { headers: { 'User-Agent': userAgent } });
    const source = userAgent.match(/Yeti|Googlebot|bingbot/u)?.[0];
    if (!response || response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) {
      await response?.body?.cancel();
      return [`${source} HTTP ${response?.status || 0}`];
    }
    const doc = parse(await response.text());
    const title = doc.querySelector('head title')?.text?.trim();
    const canonical = doc.querySelector('head link[rel="canonical"]')?.getAttribute('href');
    const siteName = meta(doc, 'property', 'og:site_name');
    const description = meta(doc, 'name', 'description');
    const robots = meta(doc, 'name', 'robots') + ' ' + (response.headers.get('x-robots-tag') ?? '');
    const phone = /(?:^|\D)\d{4}-\d{4}(?:\D|$)/u;
    if (!canonical || sameSite(canonical)?.href !== url.href) findings.push(`${source} canonical`);
    if (/\b(?:noindex|none)\b/iu.test(robots)) findings.push(`${source} noindex`);
    if (!siteName.includes('제이앤디시스템') || !phone.test(siteName)) findings.push(`${source} og:site_name`);
    if (!title || !phone.test(title) || !phone.test(description)) findings.push(`${source} 제목·설명·전화번호`);
    const images = [['og:image', meta(doc, 'property', 'og:image')],
      ...(target.image === undefined ? [] : [['사이트맵 대표 이미지', target.image]])];
    const imageErrors = await Promise.all(images.map(async ([kind, raw]) => {
      const image = raw && sameSite(raw);
      if (!image) return `${source} ${kind}`;
      const key = `${source}:${image.href}`;
      if (!assets.has(key)) {
        assets.set(key, open(image.href, base, { headers: { 'User-Agent': userAgent } }).then(async res => {
          const ok = res?.status === 200 && /^image\/(?:jpeg|png)\b/iu.test(res.headers.get('content-type') ?? '');
          await res?.body?.cancel();
          return ok;
        }));
      }
      return await assets.get(key) ? '' : `${source} ${kind} 응답`;
    }));
    return [...findings, ...imageErrors.filter(Boolean)];
  }))).flat();
  return { ...target, errors };
}

export async function checkFeeds(base = site) {
  const markers = new Map([
    ['/robots.txt', /^User-Agent:/imu], ['/sitemap.xml', /<urlset\b/u], [priorityPath, /<urlset\b/u], ['/rss.xml', /<rss\b/u],
  ]);
  const feeds = await Promise.all([...markers].map(async ([path, marker]) => {
    const res = await open(path, base);
    const text = await res?.text() ?? '';
    return { path, http: res?.status || 0, ok: res?.status === 200 && marker.test(text) };
  }));
  const key = await verifyIndexNow(base);
  return [...feeds, { path: 'IndexNow 루트 키', http: key ? 200 : 0, ok: !!key }];
}

async function verifyIndexNow(base = site) {
  for (const key of new Set([process.env.INDEXNOW_KEY, proof.key])) {
    if (!/^[A-Za-z0-9-]{8,128}$/u.test(key ?? '')) continue;
    const keyLocation = `${root}${key}.txt`;
    const check = await open(keyLocation, base);
    const body = await check?.text();
    if (check?.status === 200 && body?.trim() === key) return { key, keyLocation };
  }
  return null;
}

const json = value => ({ method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(value) });
async function result(provider, response, targets = [], transform) {
  const accepted = provider.endsWith('IndexNow') ? [200, 202].includes(response?.status) : response?.ok === true;
  const detail = accepted && transform ? await response.json().then(transform).catch(() => null) : undefined;
  if (response?.body && !response.bodyUsed) await response.body.cancel();
  return { provider, status: accepted && detail !== null ? 'accepted' : 'failed', http: response?.status ?? 0,
    targets, ...(detail !== undefined ? { detail } : {}), at: new Date().toISOString() };
}
const skipped = (provider, message, targets = []) => ({ provider, status: 'skipped', message, targets, at: new Date().toISOString() });

export async function indexNow(urls, engine = 'naver') {
  const targets = urls.filter(url => sameSite(url));
  const provider = engine === 'bing' ? 'Bing IndexNow' : 'Naver IndexNow';
  const endpoint = engine === 'bing' ? 'https://www.bing.com/indexnow' : 'https://searchadvisor.naver.com/indexnow';
  if (!targets.length) return skipped(provider, '제출할 URL 없음');
  const ownership = await verifyIndexNow();
  if (!ownership) return skipped(provider, '운영 도메인에서 키를 확인하지 못함', targets);
  return result(provider, await request(endpoint, json({ host: 'jndsystem.kr', ...ownership, urlList: targets }), 2), targets);
}

export async function publishWebSub() {
  return result('WebSub', await request(webSub, { method: 'POST', body: new URLSearchParams({
    'hub.mode': 'publish', 'hub.url': site + '/rss.xml',
  }) }), [site + '/rss.xml']);
}

function googleIdentity() {
  const fromJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ? JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) : {};
  return {
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || fromJson.client_email,
    key: (process.env.GOOGLE_PRIVATE_KEY || fromJson.private_key)?.replaceAll('\\n', '\n'),
  };
}

async function googleToken() {
  const { email, key } = googleIdentity();
  if (!email || !key) return null;
  const iat = Math.floor(Date.now() / 1000);
  const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claim = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: email, scope: 'https://www.googleapis.com/auth/webmasters', aud: googleTokenUrl, iat, exp: iat + 900,
  });
  const signature = createSign('RSA-SHA256').update(claim).sign(key, 'base64url');
  const response = await request(googleTokenUrl, { method: 'POST', body: new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: claim + '.' + signature,
  }) });
  if (!response?.ok) {
    await response?.body?.cancel();
    throw new Error(`Google 인증 HTTP ${response?.status || 0}`);
  }
  const token = (await response.json()).access_token;
  if (!token) throw new Error('Google 인증 응답에 토큰이 없음');
  return token;
}

export async function submitGoogle({ sitemaps = feedPaths.slice(0, 2), inspection = [] } = {}) {
  let token;
  try { token = await googleToken(); }
  catch { return [skipped('Google Sitemaps API', '서비스 계정 인증 실패')]; }
  if (!token) return [skipped('Google Sitemaps API', '서비스 계정 환경변수 미설정')];
  const property = process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY || root;
  if (![root, 'sc-domain:jndsystem.kr'].includes(property)) {
    return [skipped('Google Sitemaps API', '제이앤디 Search Console 속성을 확인해 주세요')];
  }
  const headers = { Authorization: 'Bearer ' + token };
  const base = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(property) + '/sitemaps/';
  const output = await Promise.all(sitemaps.map(async path => {
    const url = site + path;
    return result('Google Sitemaps API', await request(base + encodeURIComponent(url), { method: 'PUT', headers }), [url]);
  }));
  for (const inspectionUrl of inspection.filter(url => sameSite(url)).slice(0, 10)) {
    const body = json({ inspectionUrl, siteUrl: property, languageCode: 'ko-KR' });
    const res = await request('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      ...body, headers: { ...headers, ...body.headers },
    });
    output.push(await result('Google URL Inspection', res, [inspectionUrl], data => {
      const status = data?.inspectionResult?.indexStatusResult;
      return status ? Object.fromEntries(['verdict', 'coverageState', 'robotsTxtState', 'lastCrawlTime']
        .map(key => [key, status[key]])) : null;
    }));
    if (res?.status === 429) break;
  }
  return output;
}

export async function submitBing(urls, feeds = feedPaths) {
  const key = process.env.BING_WEBMASTER_API_KEY?.trim();
  const output = [];
  if (!key) return [skipped('Bing Webmaster API', 'BING_WEBMASTER_API_KEY 미설정', urls)];
  const endpoint = (operation, fields = {}) => bingEndpoint + operation + '?' + new URLSearchParams({ ...fields, apikey: key });
  await Promise.all(feeds.map(async path => {
    const feedUrl = site + path;
    output.push(await result('Bing Webmaster 피드', await request(endpoint('SubmitFeed'), json({ siteUrl: root, feedUrl })), [feedUrl]));
  }));
  const remaining = urls.filter(url => sameSite(url));
  if (!remaining.length) return output;
  const response = await request(endpoint('GetUrlSubmissionQuota', { siteUrl: root }));
  const quota = await result('Bing Webmaster 할당량', response, [], data => data?.d ?? null);
  output.push(quota);
  const daily = quota.detail?.DailyQuota ?? quota.detail?.dailyQuota;
  if (!Number.isInteger(daily) || daily <= 0) {
    output.push(skipped('Bing Webmaster URL', '일일 잔여 할당량을 확인할 수 없거나 소진됨', remaining));
    return output;
  }
  const limit = Math.min(daily, remaining.length);
  for (let at = 0; at < limit; at += 500) {
    const urlList = remaining.slice(at, Math.min(at + 500, limit));
    const sent = await result('Bing Webmaster URL', await request(endpoint('SubmitUrlBatch'), json({ siteUrl: root, urlList })), urlList);
    output.push(sent);
    if (sent.status !== 'accepted') break;
  }
  return output;
}
