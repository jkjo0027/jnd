#!/usr/bin/env node
// Run only against an isolated local CMS fixture, with search notifications disabled.
import assert from 'node:assert/strict';
const base = process.env.TEST_BASE || 'http://127.0.0.1:3000';
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'Local fixture server required');
const login = await fetch(base + '/api/admin/login/', {
  method: 'POST', redirect: 'manual', body: new URLSearchParams({ id: process.env.ADMIN_ID || 'owner', pw: process.env.ADMIN_PW || 'test-pass-1234', next: '/admin/' }),
});
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
assert.ok(cookie.startsWith('jnd_admin='), 'Local administrator login');
async function api(path, method = 'GET', body) {
  const response = await fetch(base + path, { method, headers: { cookie, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result).slice(0, 400));
  return result;
}
const read = async (path, agent = 'Yeti/1.1') => {
  const response = await fetch(base + path, { redirect: 'manual', headers: { 'user-agent': agent } });
  return { status: response.status, html: await response.text() };
};
const endpoint = id => `/api/admin/content/${id}/`;
const action = (id, name) => api(endpoint(id), 'POST', { action: name });
async function waitForCheck(id, status) {
  for (let i = 0; i < 50; i++) {
    const { page } = await api(endpoint(id));
    if (page.status === status && page.check?.ok) return page;
    if (page.status === 'error') assert.fail(JSON.stringify(page.check));
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.fail(`Publication check timeout: ${id}`);
}
const regions = [
  ['수원', '인계동', '/수원/팔달구/', '롤러 교체'],
  ['평택', '고덕동', '/평택/', '상부센서 교체'],
  ['용인', '동천동', '/areas/coverage/용인시/수지구/', '무선스위치 교체'],
  ['용인', '남동', '/areas/coverage/용인시/처인구/', '벨트 교체'],
];
const docs = [];
async function create(i) {
  const [city, dong, district, work] = regions[i % 4];
  const title = `검증용 ${city}자동문수리 ${dong} ${work} ${i}`;
  const region = `/${city}/${dong}/`;
  const { page } = await api('/api/admin/content/', 'POST', { type: 'case', title });
  const summary = `로컬 검증 자료 ${i}번. ${city} ${dong}의 ${work} 사례 연결과 검색 문서 출력 동작을 확인하는 시험입니다.`;
  const body = `## 로컬 검증 ${i}\n\n${summary} 이 글은 독립된 테스트 저장소에서만 작성한 샘플입니다. 승인 이전과 승인 이후의 접근 상태를 확인하는 자료입니다. 공개 기록과 초안을 구분하고 검색 수집 대상에 올바른 주소만 포함되는지 확인합니다.\n\n- **지역 연결 확인**\n- 사진 없는 카드에서 본문이 보이는지 확인\n\n각 지역 목록에 등록 순서가 반영되는지, 해당 서비스의 목록에서 이 사례를 찾아 개별 페이지로 이동할 수 있는지 검사합니다. 운영 고객의 실제 게시물이나 작업 기록에 영향을 주지 않습니다. 검증 ${i}는 별도의 테스트 케이스로 승인, 수정 및 비공개 전환 시 내부 링크와 메타데이터의 변화를 확인합니다.`;
  const related = [encodeURI(region), `/services/${i % 3 === 1 ? 'sensor' : i % 3 === 2 ? 'switch' : 'repair'}/`, 'https://jndsystem.kr/admin/', '/admin/', '/%2e%2e/', '/%ED/', '//example.com/', '/수원/인계동/?x=1'];
  const saved = await api(endpoint(page.id), 'PUT', { ifVersion: page.version, patch: { title, summary, body, hub: i === 0 ? encodeURI(region) : '/cases/', related, caseArea: i === 1 ? `/${city}/` : i === 2 ? region : i === 3 ? district : null, keyword: i === 3 ? { id: 'K-QA', keyword: '용인 처인구 자동문수리', intent: '용인 처인구 자동문수리' } : null, caseKind: 'repair', fields: { place: `${city} ${dong} 검증용 현장`, sym: '검증용 작동 증상', check: '검증용 원인 확인', act: `${work} 시험 ${i}`, res: '교체 후 작동 상태에 대한 별도 확인 내용은 제공되지 않았습니다.' } } });
  assert.deepEqual(saved.validation.errors, []);
  assert.deepEqual(saved.page.related, [region, related[1]]);
  assert.equal(saved.page.hub, i === 0 ? region : '/cases/');
  assert.equal((await read(page.path)).status, 404);
  const doc = { ...saved.page, city, dong, district, region };
  docs.push(doc);
  return doc;
}
for (let i = 0; i < 10; i++) {
  const doc = await create(i);
  await action(doc.id, 'publish');
  await waitForCheck(doc.id, 'published');
  console.log(`Published local fixture ${i + 1}/10`);
}
const parallel = await Promise.all([create(10), create(11)]);
assert.notEqual(parallel[0].id, parallel[1].id);
await Promise.all(parallel.map(doc => action(doc.id, 'publish')));
await Promise.all(parallel.map(doc => waitForCheck(doc.id, 'published')));
const sitemap = (await read('/sitemap.xml')).html;
const rss = (await read('/rss.xml')).html;
const directory = (await read('/cases/')).html;
for (const doc of docs) {
  const page = await read(doc.path);
  const main = page.html.match(/<main[\s\S]*?<\/main>/u)?.[0] || '';
  assert.equal(page.status, 200);
  assert.ok(page.html.includes(`rel="canonical" href="https://jndsystem.kr${doc.path}"`));
  assert.equal((page.html.match(/rel="canonical"/gu) || []).length, 1);
  assert.ok(main.includes(doc.title) && main.includes('지역 연결 확인'));
  assert.ok(!main.includes('별도 확인 내용은 제공되지 않았습니다.'));
  assert.ok(main.includes(encodeURI(doc.region)) || main.includes(doc.region));
  for (const path of [doc.region, `/${doc.city}/`, doc.district, '/services/repair/']) {
    const html = (await read(path)).html;
    assert.ok(html.includes(`href="${doc.path}"`), `${path} should contain ${doc.path}`);
  }
  for (const xml of [sitemap, rss]) assert.ok(xml.includes(`https://jndsystem.kr${doc.path}`));
  assert.ok(directory.includes(`href="${doc.path}"`));
}
const first = docs[0];
const { page: current } = await api(endpoint(first.id));
const edited = await api(endpoint(first.id), 'PUT', { ifVersion: current.version, patch: { title: current.title + ' 수정' } });
assert.ok(edited.page.title.endsWith('수정'));
assert.ok(!(await read(first.path)).html.includes(`<h1>${edited.page.title}</h1>`));
await action(first.id, 'publish');
const updated = await waitForCheck(first.id, 'published');
assert.equal(updated.path, first.path);
assert.ok((await read(first.path)).html.includes(`<h1>${updated.title}</h1>`));
await action(first.id, 'unpublish');
await waitForCheck(first.id, 'unpublished');
assert.equal((await read(first.path)).status, 404);
for (const path of ['/cases/', '/sitemap.xml', '/rss.xml', first.region]) assert.ok(!(await read(path)).html.includes(first.path));
await action(first.id, 'publish');
assert.equal((await waitForCheck(first.id, 'published')).path, first.path);
console.log('PASS: 10 sequential + 2 concurrent cases, Korean paths, region/service links, RSS/sitemap, draft isolation, edit, unpublish, republish');
