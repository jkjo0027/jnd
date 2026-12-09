import { readFile, rename, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { inspectTopicCatalog, planTopicRelease, topicGuidePath } from '../src/lib/seo-quality-gate.ts';

const { values } = parseArgs({ options: {
  start: { type: 'string' }, daily: { type: 'string', default: '15' }, apply: { type: 'boolean' },
} });
if (Date.parse(values.start ?? '') < Date.now()) throw new Error('Use a future start time for new releases.');
const file = new URL('../data/seo/field-topics.json', import.meta.url);
const original = await readFile(file, 'utf8');
const catalog = JSON.parse(original);
const { records } = JSON.parse(await readFile(new URL('../data/registry/publication-ledger.json', import.meta.url), 'utf8'));
const cases = new Set(records.filter(record => record.type === 'case' && record.contentStatus === 'PUBLISHED'
  && record.indexEligibility && record.indexPolicy === 'index').map(record => record.path));
const { errors, quality } = inspectTopicCatalog(catalog, records.map(record => ({
  path: record.path, title: record.primaryIntent, intent: record.primaryIntent,
})), url => cases.has(url));
if (errors.length) throw new Error(`Fix catalog errors before scheduling: ${errors.join(', ')}`);
const plan = planTopicRelease(catalog, quality, values.start ?? '', Number(values.daily));
console.log(JSON.stringify({ mode: values.apply ? 'apply' : 'preview',
  awaitingApproval: catalog.guides.filter(guide => guide.review !== 'approved').length,
  blocked: [...quality].filter(([, reasons]) => reasons.length).map(([path, reasons]) => ({ path, reasons })),
  schedule: plan }, null, 2));
if (values.apply && plan.length) {
  const scheduled = new Map(plan.map(item => [item.path, item.publishedAt]));
  for (const guide of catalog.guides) {
    const timestamp = scheduled.get(topicGuidePath(guide.parentHubSlug, guide.slug));
    if (timestamp) guide.publishedAt = timestamp;
  }
  const temporary = new URL(`./field-topics.${process.pid}.tmp`, file);
  if (await readFile(file, 'utf8') !== original) throw new Error('The catalog changed during scheduling. Run again.');
  await writeFile(temporary, JSON.stringify(catalog, null, 2) + '\n', { flag: 'wx' });
  await rename(temporary, file);
}
