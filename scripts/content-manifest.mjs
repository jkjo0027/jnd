#!/usr/bin/env node
// 본문 제공처가 있는 pageId 목록을 기록한다 (validate-registry 가 approved/review 페이지의 본문 존재를 확인)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const ids = new Set(['C-home', 'C-b2b', 'H-areas', 'H-guides', 'H-cases', 'H-services', 'S-about', 'S-faq', 'S-contact', 'S-privacy', 'C-seoul', 'C-gyeonggi']);
for (const m of read('src/content/services.ts').matchAll(/pageId: '([^']+)'/g)) ids.add(m[1]);
for (const m of read('src/content/regions.ts').matchAll(/pageId: '([^']+)'/g)) ids.add(m[1]);
// 생성 본문(compose.ts): 56 지역 × 5 서비스 전부
const cand = JSON.parse(read('data/registry/candidate-pages.json'));
for (const p of cand.pages) if (/^R\d{2}-/.test(p.pageId)) ids.add(p.pageId);
for (const [rid, places] of Object.entries(JSON.parse(read('src/content/local-neighborhoods.json')))) {
  for (const { name } of places) ids.add(rid.toUpperCase() + '-local-' + name);
}
for (const [rid, city] of Object.entries(JSON.parse(read('src/content/gyeonggi-districts.json')))) {
  for (const d of city.places) if (!ids.has(rid.toUpperCase() + '-local-' + d.name)) ids.add(rid.toUpperCase() + '-district-' + d.code);
}
const official = JSON.parse(read('src/content/priority-localities.json')).cities;
const ledger = JSON.parse(read('data/registry/publication-ledger.json')).records;
for (const record of ledger.filter(r => /^\/areas\/coverage\/(?:용인시|수원시)\/[^/]+구\/$/u.test(r.path))) {
  const [, , , city, district] = record.path.split('/');
  if (Object.values(official[city.replace(/시$/u, '')] ?? {}).some(place => place.gu === district)) ids.add(record.pageId);
}
for (const places of Object.values(JSON.parse(read('src/content/gyeonggi-legal.json')))) {
  for (const place of places) ids.add('GG-legal-' + place.code);
}
for (const f of ['src/content/guides.ts', 'src/content/guides-more.ts']) for (const m of read(f).matchAll(/id: '(g\d{2})'/g)) ids.add(m[1].toUpperCase());
for (const m of read('src/content/site-data.ts').matchAll(/\{ id: '(c\d)'/g)) ids.add('CASE-' + m[1]);
for (const m of read('src/content/area-records.ts').matchAll(/^\s*slug: '([a-z0-9-]+)',/gm)) ids.add('CASE-' + m[1]);
ids.add('HB-index');
for (const { slug } of JSON.parse(read('src/content/handbook.json')).articles) ids.add('HB-' + slug);
ids.add('EQ-index');
for (const { slug } of JSON.parse(read('src/content/equipment-models.json')).items) ids.add('EQ-' + slug);
for (const { id } of JSON.parse(read('src/content/parts-catalog.json'))) ids.add('EQ-part-' + id);
for (const { slug } of JSON.parse(read('src/content/branch-cases.json'))) ids.add('CASE-' + slug);
for (const pair of JSON.parse(read('src/content/part-comparison-pairs.json'))) ids.add('EQ-compare-' + pair.join('-'));
const out = { generatedAt: new Date().toISOString().slice(0, 10), pageIds: [...ids].sort() };
fs.writeFileSync(path.join(ROOT, 'data/registry/content-manifest.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`[content-manifest] ${ids.size} pageIds`);
