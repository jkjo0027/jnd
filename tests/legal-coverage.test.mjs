import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const json = (file) => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));

test('법정동별 대표 주소와 실제 관할 행정동을 연결하고 동명 법정동은 구로 구분한다', () => {
  const data = json('src/content/gyeonggi-legal.json');
  const records = new Map(json('data/registry/publication-ledger.json').records.map(r => [r.path, r]));
  const codes = new Set();
  const paths = new Set();
  for (const [city, places] of Object.entries(data)) {
    for (const place of places) {
      const path = '/' + city + '/' + place.slug + '/';
      const entry = records.get(path);
      assert(!codes.has(place.code) && !paths.has(path), path);
      codes.add(place.code);
      paths.add(path);
      assert.equal(entry.pageId, 'GG-legal-' + place.code);
      assert.equal(entry.finalPath, path);
      assert(entry.indexEligibility);
      assert(place.admins.length > 0);
      for (const name of place.admins) assert(records.get('/' + city + '/' + name + '/')?.indexEligibility, name);
      for (const sector of place.sectors) assert(sector.name && sector.count > 0 && sector.count <= place.count, path);
      for (const road of place.roads) {
        assert(road.numbers.length && road.kind.length, path);
        assert(road.buildings >= road.numbers.length && road.businesses >= road.buildings && road.businesses <= place.count, path);
        if (road.shared) assert(road.shared.count > 1 && road.shared.count <= road.businesses, path);
      }
    }
  }
  assert.equal(codes.size, 456);
  assert(paths.has('/화성/동탄구-능동/') && paths.has('/화성/병점구-능동/'));
});
