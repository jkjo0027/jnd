import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
function fixture() {
  let published = [];
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    if (filename.endsWith('.json')) return JSON.parse(fs.readFileSync(filename, 'utf8'));
    const loaded = { exports: {} }; cache.set(filename, loaded);
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
    const require = name => {
      if (name === '@/lib/server/content') return { livePages: async () => published };
      let target = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : path.resolve(path.dirname(filename), name);
      if (!path.extname(target)) target += '.ts';
      return load(target);
    };
    vm.runInNewContext(code, { module: loaded, exports: loaded.exports, require, Buffer, Response, process: { env: {} } }, { filename });
    return loaded.exports;
  }
  return { rss: load(path.join(root, 'src/lib/rss.ts')), route: load(path.join(root, 'src/app/rss.xml/route.ts')), publish: pages => { published = pages; } };
}
const groups = read('src/content/handbook-groups.json');
const publicCases = read('data/registry/publication-ledger.json').records.filter(r =>
  r.type === 'case' && r.contentStatus === 'PUBLISHED' && r.indexEligibility);
const branchCases = new Map(read('src/content/branch-cases.json').map(record => [`/cases/${record.slug}/`, record]));
const equipment = read('src/content/equipment-models.json');
const publicGuidePaths = read('data/registry/publication-ledger.json').records.filter(r =>
  /^\/guides\/g\d+\/$/.test(r.path) && r.contentStatus === 'PUBLISHED' && r.indexEligibility && r.indexPolicy === 'index').map(r => r.path);
const fixedItemCount = groups.length + publicCases.length + equipment.items.length + publicGuidePaths.length;
const page = (extra = {}) => ({ type: 'guide', path: '/guides/gd-rss-fixture/', status: 'published', title: '공개 RSS 검증 글', summary: '공개된 요약 전체', body: '## 별도 본문\n\n첫 문단입니다.\n\n- 목록 항목입니다.', fields: { answer: '답변 전체', safe: '안전 항목 전체', stop: '중지 기준 전체', pro: '전문가 진단 전체' }, photos: [{ id: 'abcdef123456', sizes: [480, 960], alt: '실제 사진 설명', caption: '사진 설명 전체' }], publishedAt: '2026-11-06', createdAt: '2026-11-05', updatedAt: '2026-11-13', createdBy: 'PRIVATE_AUTHOR', ...extra });
const escaped = text => text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]);

test('RSS includes every reviewed handbook article with its complete unique body and original publication date', () => {
  const { rss } = fixture(), items = rss.handbookFeedItems();
  const { articles, categories } = read('src/content/handbook.json'), editorial = read('src/content/handbook-editorial.json');
  assert.equal(items.length, groups.length);
  assert.equal(new Set(items.map(x => x.path)).size, groups.length);
  for (const article of articles) {
    const item = items.find(x => x.path === `/handbook/${groups.find(g => g.topics.includes(article.slug)).slug}/`), detail = editorial[article.slug];
    const category = categories.find(x => x.id === article.category);
    for (const text of [article.answer, ...article.checks, article.decision, ...article.handoff, article.example, detail.explanation, detail.question, category.introduction, ...detail.comparisons.flatMap(x => [x.situation, x.nextStep])]) assert.ok(item.html.includes(escaped(text)), article.slug);
    assert.equal(item.published, article.publishedAt);
  }
  const output = rss.renderRss();
  assert.equal((output.match(/<item>/g) || []).length, fixedItemCount);
  assert.match(output, /xmlns:dc="http:\/\/purl\.org\/dc\/elements\/1\.1\/"/);
  assert.equal((output.match(/<dc:creator>제이앤디시스템<\/dc:creator>/g) || []).length, groups.length + publicGuidePaths.length);
  assert.ok(Buffer.byteLength(output) < 9_000_000);
  assert.ok(!output.includes('/admin/') && !output.includes('/preview/'));
});

test('RSS makes published cases individually discoverable with their recorded evidence and dates', () => {
  const { rss } = fixture();
  const items = rss.caseFeedItems();
  assert.deepEqual(Array.from(items, item => item.path).sort(), publicCases.map(c => c.path).sort());
  const output = rss.renderRss();
  for (const record of publicCases) {
    const item = items.find(x => x.path === record.path);
    assert.equal(item.published, record.publishedAt);
    const entry = (output.match(/<item>[\s\S]*?<\/item>/g) || []).find(x => x.includes(`<link>https://jndsystem.kr${record.path}</link>`));
    assert.ok(entry, record.path);
    if (/^\/cases\/c\d+\/$/.test(record.path)) {
      assert.ok(entry.includes('<img src="https://jndsystem.kr/photos/'), record.path);
      assert.ok(entry.includes('<h2>점검</h2>') && entry.includes('<h2>결과</h2>'), record.path);
    } else if (branchCases.has(record.path)) {
      const branchCase = branchCases.get(record.path);
      for (const text of [branchCase.summary, branchCase.work, branchCase.result, branchCase.handoff, branchCase.source]) {
        assert.ok(entry.includes(escaped(text)), record.path);
      }
    } else {
      assert.ok(entry.includes('<h2>현장 확인과 작업</h2>') && entry.includes('<h2>시공 사양</h2>'), record.path);
      assert.ok(entry.includes('기존 홈페이지 시공갤러리') && !entry.includes('<img '), record.path);
    }
    assert.equal(entry.includes('<pubDate>'), Boolean(record.publishedAt));
  }
});

test('RSS route reads approved public snapshots on each request and removes unpublished content without a deploy', async () => {
  const f = fixture(); f.publish([page(), page({ path: '/guides/gd-private/', status: 'draft', title: 'PRIVATE_DRAFT' }), page({ path: '/admin/content/private/', title: 'PRIVATE_PATH' })]);
  const response = await f.route.GET(), output = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/rss\+xml; charset=utf-8/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((output.match(/<item>/g) || []).length, fixedItemCount + 1);
  for (const text of ['공개 RSS 검증 글', '답변 전체', '안전 항목 전체', '중지 기준 전체', '전문가 진단 전체', '첫 문단입니다.', '목록 항목입니다.', '사진 설명 전체']) assert.ok(output.includes(text), text);
  assert.match(output, /https:\/\/jndsystem.kr\/uploads\/abcdef123456-960.webp/);
  for (const secret of ['PRIVATE_AUTHOR', 'PRIVATE_DRAFT', 'PRIVATE_PATH']) assert.ok(!output.includes(secret));
  f.publish([]);
  const removed = await (await f.route.GET()).text();
  assert.equal((removed.match(/<item>/g) || []).length, fixedItemCount);
  assert.ok(!removed.includes('/guides/gd-rss-fixture/'));
});

test('RSS escapes markup and invalid XML controls instead of executing editor text', () => {
  const { rss } = fixture();
  const output = rss.renderRss([page({ title: '검증 & <script> ]]> \u0001', body: '<script>alert("fixture")</script>\n\n일반 본문' })]);
  assert.ok(output.includes('검증 &amp; &lt;script&gt; ]]&gt;'));
  assert.ok(!output.includes('\u0001') && !output.includes('<script>'));
  assert.ok(output.includes('&lt;script&gt;alert(&quot;fixture&quot;)&lt;/script&gt;'));
});

test('Equipment entries contain the model-specific observations and the reviewed source', () => {
  const { rss } = fixture();
  const entries = rss.equipmentFeedItems();
  assert.equal(entries.length, equipment.items.length);
  for (const item of equipment.items) {
    const entry = entries.find(candidate => candidate.path === `/equipment/${item.slug}/`);
    assert.ok(entry, item.slug);
    const [sourceName, sourceUrl] = equipment.sources[item.source];
    for (const text of [item.fact, item.decision, ...item.checklist, sourceName, sourceUrl]) {
      assert.ok(entry.html.includes(escaped(text)), item.slug);
    }
    for (const text of [...(item.specs ?? []).flatMap(spec => [spec.label, spec.value]), ...(item.application?.paragraphs ?? [])]) {
      assert.ok(entry.html.includes(escaped(text)), item.slug);
    }
  }
});

test('Published guides have unique RSS entries with diagnostic, safety, and FAQ content', () => {
  const { rss } = fixture();
  const items = rss.guideFeedItems();
  assert.deepEqual(Array.from(items, item => item.path).sort(), publicGuidePaths.sort());
  const output = rss.renderRss();
  const sample = items.find(item => item.path === '/guides/g04/');
  assert.ok(sample.html.includes('<dl>') && sample.html.includes('<h2>전문가가 하는 진단</h2>'));
  assert.ok(sample.html.includes('<h2>자주 묻는 질문</h2>'));
  assert.ok(sample.html.includes('자동문 센서와 버튼 중 어디에 문제가 있을까요?'));
  assert.match(sample.html, /<h2>자동문 센서와 버튼 중 어디에 문제가 있을까요\?<\/h2><p>버튼으로는 열리고/);
  assert.ok(sample.html.includes('href="https://jndsystem.kr/cases/c2/"'));
  assert.ok(sample.html.includes('href="https://jndsystem.kr/equipment/parts/384/"'));
  assert.ok(items.find(item => item.path === '/guides/g18/').html.includes('<caption>신규 설치와 기존 문 교체의 견적 항목</caption>'));
  assert.ok(items.find(item => item.path === '/guides/g18/').html.includes('href="https://jndsystem.kr/cases/c7/"'));
  const installation = items.find(item => item.path === '/guides/g20/').html;
  for (const slug of ['suwon-academy-door-remodel', 'ansan-dust-control-room', 'siheung-office-double-sliding-door']) {
    assert.ok(installation.includes(`href="https://jndsystem.kr/cases/${slug}/"`), slug);
  }
  assert.ok(installation.includes('외부 카드리더기를 연결했습니다.'));
  assert.ok(installation.includes('href="https://jndsystem.kr/services/b2b/"'));
  assert.match(output, /<link>https:\/\/jndsystem\.kr\/guides\/g04\/<\/link>/);
  const priority = new Set(read('data/seo/tier1-100-urls.json').flatMap(group => group.links.map(link => link.path)));
  const urls = [...output.matchAll(/<item><title>[^<]*<\/title><link>https:\/\/jndsystem\.kr([^<]*)<\/link>/g)].map(match => match[1]);
  const lastPriority = urls.findLastIndex(url => priority.has(url));
  assert.ok(urls.slice(0, lastPriority + 1).every(url => priority.has(url)));
});
