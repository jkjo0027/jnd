import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inspectTopicCatalog, planTopicRelease, topicGuidePath, topicPublication } from '../src/lib/seo-quality-gate.ts';

const catalog = JSON.parse(readFileSync(new URL('../data/seo/field-topics.json', import.meta.url), 'utf8'));
const [sample] = catalog.guides;
const path = topicGuidePath(sample.parentHubSlug, sample.slug);
const cases = new Set(['/cases/c4/', '/cases/c6/']);
const cite = url => cases.has(url);
const release = '2027-01-01T09:00:00+09:00';
const time = Date.parse(release);
const approved = { ...sample, review: 'approved', verifiedBy: 'Fixture review team', publishedAt: release };

test('requires approval, due time and verified contextual evidence', () => {
  const inspected = inspectTopicCatalog(catalog, [], cite);
  assert.deepEqual(inspected.errors, []);
  assert.deepEqual(inspected.quality.get(path), []);
  assert.equal(topicPublication(sample, [], time), 'private');
  assert.equal(topicPublication(approved, [], time - 1), 'private');
  assert.equal(topicPublication(approved, [], time), 'public');
  const rejected = inspectTopicCatalog({ ...catalog, guides: [approved] }, [], () => false);
  assert.ok(rejected.quality.get(path).includes('evidence'));
  assert.equal(topicPublication(approved, rejected.quality.get(path), time), 'review');
});

test('finds canonical and intent collisions and holds near-duplicate material', () => {
  const peer = { ...sample, slug: 'renamed-entry', title: '새로운 안내 제목', searchIntent: '별도 판단 항목',
    answer: sample.answer.replace('마감', '정리') };
  const checked = inspectTopicCatalog({ ...catalog, guides: [sample, peer] }, [], cite);
  assert.deepEqual(checked.errors, []);
  assert.ok(checked.quality.get(path).includes('similar-evidence'));
  const collision = inspectTopicCatalog(catalog, [{ path, title: '기존 글', intent: sample.searchIntent }], cite);
  assert.deepEqual(collision.errors, [path]);
});

test('a schedule of 500 approved rows fills calendar slots while preserving existing appointments', () => {
  const guides = [approved, ...Array.from({ length: 500 }, (_, i) => ({ ...approved, slug: `fixture-${i}`, publishedAt: null }))];
  const paths = new Map(guides.map(item => [topicGuidePath(item.parentHubSlug, item.slug), []]));
  const plan = planTopicRelease({ ...catalog, guides }, paths, release, 15);
  assert.equal(plan.length, 500);
  assert.equal(plan.filter(item => item.publishedAt === '2027-01-01T00:00:00.000Z').length, 14);
  assert.equal(plan.at(-1).publishedAt, '2027-02-03T00:00:00.000Z');
  assert.equal(guides.filter(item => item.publishedAt).length, 1);
  assert.throws(() => planTopicRelease(catalog, paths, '2027-01-01', 0));
});
