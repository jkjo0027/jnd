import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
test('공개된 경기도 행정동의 주소, 상권 집계, 시·군 연결이 서로 일치한다', () => {
  const cities = read('src/content/gyeonggi-districts.json');
  const aliases = read('data/registry/area-aliases.json').baseRegions;
  const ledger = new Map(read('data/registry/publication-ledger.json').records.map(r => [r.path,r]));
  const codes = new Set();
  assert.equal(Object.keys(cities).length, 29);
  for (const [rid, city] of Object.entries(cities)) {
    const { label, name } = aliases.find(a => a.regionId === rid);
    assert.equal(name, city.city);
    const names = new Set(city.places.map(p => p.name));
    assert.equal(names.size, city.places.length);
    assert.equal(city.total, city.places.reduce((sum,p) => sum + p.total, 0));
    for (const district of city.places) {
      assert.match(district.code, /^41\d{8}$/);
      assert(!codes.has(district.code));
      codes.add(district.code);
      const url = '/' + label + '/' + district.name + '/';
      const record = ledger.get(url);
      assert(record?.indexEligibility && record.finalPath === url && record.parent === '/' + label + '/', url);
      assert(district.legal.length && district.industries.length && district.roads.length, url);
      for (const r of district.roads) {
        assert(r.count <= district.total && r.low > 0 && r.high >= r.low, url);
        assert(r.neighbors.every(n => n !== district.name && names.has(n)), url);
      }
    }
  }
  assert.equal(codes.size, 538);
});
