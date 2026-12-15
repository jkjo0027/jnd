import { mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { checkFeeds, checkPage, indexNow, publishWebSub, readPublicTargets, site, submitBing, submitGoogle } from '../netlify/lib/search-submit.mjs';

const { values } = parseArgs({ options: {
  'dry-run': { type: 'boolean' }, only: { type: 'string' }, regions: { type: 'string' },
  resume: { type: 'boolean' }, base: { type: 'string' },
} });
const { ['dry-run']: dryRun, only, resume } = values;
const base = values.base?.replace(/\/$/u, '') || site;
const regions = values.regions?.split(',').map(value => value.trim());
const labels = ['공통', '동탄', '용인', '수원', '평택'];
if (only && !['naver', 'bing', 'google'].includes(only)) throw Error('--only=naver|bing|google');
if (regions?.some(region => !labels.slice(1).includes(region))) throw Error('--regions=동탄,용인,수원,평택');
if (base !== site && (!dryRun || !/^http:\/\/(?:127\.0\.0\.1|localhost):\d{1,5}$/u.test(base))) {
  throw Error('--base는 로컬 드라이런에만 사용할 수 있습니다.');
}

await mkdir('reports', { recursive: true });
const lockFile = 'reports/.seo-submission.lock';
const lock = dryRun ? null : await open(lockFile, 'wx');
const stateFile = 'reports/seo-submission-state.json';
try {
  const state = resume ? await readFile(stateFile, 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return {};
    throw error;
  }) : {};
  const feedResults = await checkFeeds(base);
  let pages = [];
  let sitemapIssue;
  try { pages = await readPublicTargets(base); }
  catch (error) { sitemapIssue = error.message; }
  const targets = pages.filter(page => !regions || page.region === '공통' || regions.includes(page.region)).sort((a, b) => a.tier - b.tier);
  const checks = [];
  const assets = new Map();
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(targets.length, 8) }, async () => {
    while (cursor < targets.length) {
      const at = cursor++;
      checks[at] = await checkPage(targets[at], base, assets);
    }
  }));
  const verified = checks.filter(check => !check.errors.length);
  const blocked = checks.filter(check => check.errors.length);
  await writeFile('reports/naver-top50-urls.txt', verified.slice(0, 50).map(check => check.url).join('\n') + '\n');
  const report = { at: new Date().toISOString(), base, dryRun: Boolean(dryRun), regions: regions ?? labels.slice(1),
    feedResults, sitemapIssue, verified, blocked, submissions: [], pending: [], };
  const byUrl = new Map(verified.map(row => [row.url, row]));
  const pending = provider => verified.filter(row => state[provider]?.[row.url] !== row.lastmod).map(row => row.url);
  async function save(results) {
    for (const entry of results) {
      report.submissions.push(entry);
      if (entry.status !== 'accepted') continue;
      const accepted = state[entry.provider] ??= {};
      for (const url of entry.targets) {
        if (byUrl.has(url)) accepted[url] = byUrl.get(url).lastmod;
      }
    }
    await writeFile(stateFile + '.tmp', JSON.stringify(state) + '\n', { mode: 0o600 });
    await rename(stateFile + '.tmp', stateFile);
  }

  if (!dryRun && verified.length && feedResults.every(feed => feed.ok)) {
    if (!only || only === 'naver' || only === 'bing') {
      // IndexNow participants share each notification; submit each URL batch once.
      const route = only === 'bing' ? 'bing' : 'naver';
      const provider = route === 'bing' ? 'Bing IndexNow' : 'Naver IndexNow';
      const urls = pending(provider);
      for (let at = 0; at < urls.length; at += 500) {
        const entry = await indexNow(urls.slice(at, at + 500), route);
        await save([entry]);
        if (entry.status !== 'accepted') break;
      }
      report.pending.push({ provider, urls: pending(provider) });
    }
    if (!only || only === 'bing') {
      const provider = 'Bing Webmaster URL';
      await save(await submitBing(pending(provider)));
      report.pending.push({ provider, urls: pending(provider) });
    }
    if (!only || only === 'google') {
      const primary = verified.filter(row => row.tier === 1);
      const regional = labels.slice(1).flatMap(region => primary.filter(row => row.region === region).slice(0, 2));
      const inspection = [...new Set([site + '/', ...regional.map(row => row.url), ...primary.map(row => row.url)])]
        .filter(url => byUrl.has(url)).slice(0, 10);
      await save(await submitGoogle({ inspection }));
      await save([await publishWebSub()]);
    }
  }

  report.byRegion = labels.map(region => ({
    region, verified: verified.filter(row => row.region === region).length,
    blocked: blocked.filter(row => row.region === region).length,
  }));
  await writeFile('reports/seo-submission-report.json', JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  console.table(report.byRegion);
  console.table(report.submissions.map(({ provider, status, http, targets, message }) => ({
    provider, status, HTTP: http, targets: targets.length, message,
  })));
  if (sitemapIssue) console.error(sitemapIssue);
  for (const check of feedResults.filter(feed => !feed.ok)) console.error(check.path, check.http);
  if (blocked.length || sitemapIssue || feedResults.some(feed => !feed.ok)
    || report.submissions.some(entry => entry.status === 'failed')) process.exitCode = 1;
} finally {
  if (lock) {
    await lock.close();
    await unlink(lockFile);
  }
}
