import type { TopicCatalog, TopicGuide } from '../types/pseo';

export const topicHubPath = (hub: string) => `/guides/field/${hub}/`;
export const topicGuidePath = (hub: string, slug: string) => `${topicHubPath(hub)}${slug}/`;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const key = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const unique = (values: string[]) => new Set(values.map(key)).size === values.length && values.every(value => key(value));
const okDate = (value: string) => /T.*(?:Z|[+-]\d{2}:\d{2})$/u.test(value) && Number.isFinite(Date.parse(value));

export function seoShingles(text: string) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const result = new Set<string>();
  for (let index = 0; index + 2 < words.length; index++) result.add(words.slice(index, index + 3).join(' '));
  return result;
}

function decisions(guide: TopicGuide) {
  return [guide.answer, ...guide.comparison.rows.map(row => row.decision),
    ...guide.evidence.map(item => item.observation), ...guide.faqs.map(faq => faq.a)];
}

export function topicQuality(guide: TopicGuide, canCite: (path: string) => boolean): string[] {
  const reasons: string[] = [];
  if (!guide.summary.trim() || !guide.question.trim() || !guide.answer.trim()) reasons.push('missing-answer');
  const facts = guide.comparison.rows;
  if (!guide.comparison.caption.trim() || !unique(guide.comparison.columns)
    || facts.length < 2 || !unique(facts.map(row => row.condition))
    || facts.some(row => !row.decision.trim() || !Number.isInteger(row.source) || !guide.evidence[row.source])) reasons.push('comparison');
  if (!guide.evidence.length || !unique(guide.evidence.map(item => item.path))
    || guide.evidence.some(item => !item.title.trim() || !item.observation.trim() || !canCite(item.path))) reasons.push('evidence');
  if (guide.checklist.length < 2 || !unique(guide.checklist)) reasons.push('checklist');
  if (guide.faqs.length < 3 || !unique(guide.faqs.map(faq => faq.q))
    || guide.faqs.some(faq => !faq.a.trim())) reasons.push('faq');
  // Count evidence and decisions separately from repeated headings and navigation.
  const original = decisions(guide).map(key).filter(text => text.length > 0);
  if ([...new Set(original)].join('').length < 260) reasons.push('body-evidence-length');
  return reasons;
}

export function inspectTopicCatalog(catalog: TopicCatalog, existing: { path: string; title: string; intent: string }[], canCite: (path: string) => boolean) {
  const routes = new Set(existing.map(record => record.path));
  const titles = new Set(existing.map(record => key(record.title)));
  const intents = new Set(existing.map(record => key(record.intent)));
  const hubs = new Set<string>();
  const errors: string[] = [];
  const quality = new Map<string, string[]>();
  const guidePaths = new Set(catalog.guides.map(guide => topicGuidePath(guide.parentHubSlug, guide.slug)));
  const signatures = new Map<string, string>();
  const topicsByHub = new Map<string, { path: string; terms: Set<string> }[]>();

  for (const hub of catalog.hubs) {
    const path = topicHubPath(hub.slug);
    if (!slugPattern.test(hub.slug) || routes.has(path) || !key(hub.title) || titles.has(key(hub.title)) || !hub.summary.trim()) errors.push(path);
    hubs.add(hub.slug);
    routes.add(path);
    titles.add(key(hub.title));
  }
  for (const guide of catalog.guides) {
    const path = topicGuidePath(guide.parentHubSlug, guide.slug);
    const intent = key(guide.searchIntent);
    const title = key(guide.title);
    if (!hubs.has(guide.parentHubSlug) || !slugPattern.test(guide.slug) || routes.has(path) || !title || titles.has(title)
      || !intent || intents.has(intent) || !key(guide.primaryKeyword)
      || !okDate(guide.updatedAt) || (guide.publishedAt && !okDate(guide.publishedAt))
      || (guide.review !== 'draft' && guide.review !== 'approved')
      || (guide.review === 'approved' && !guide.verifiedBy?.trim())
      || guide.relatedSpokeSlugs.length > 6 || new Set(guide.relatedSpokeSlugs).size !== guide.relatedSpokeSlugs.length
      || guide.relatedSpokeSlugs.some(slug => slug === guide.slug || !guidePaths.has(topicGuidePath(guide.parentHubSlug, slug)))) errors.push(path);
    routes.add(path);
    titles.add(title);
    intents.add(intent);
    quality.set(path, topicQuality(guide, canCite));
    const signature = JSON.stringify([key(guide.answer), ...guide.comparison.rows.map(row => key(row.decision)).sort(), ...guide.evidence.map(item => item.path).sort()]);
    const prior = signatures.get(signature);
    if (prior) {
      quality.get(path)?.push('duplicate-evidence');
      quality.get(prior)?.push('duplicate-evidence');
    }
    signatures.set(signature, path);
    const terms = seoShingles(decisions(guide).join(' '));
    const siblings = topicsByHub.get(guide.parentHubSlug) ?? [];
    for (const sibling of siblings) {
      if (terms.size === 0 || sibling.terms.size === 0) continue;
      let common = 0;
      for (const term of terms) if (sibling.terms.has(term)) common++;
      if (common / (terms.size + sibling.terms.size - common) >= 0.72) {
        for (const url of [path, sibling.path]) {
          const issues = quality.get(url);
          if (issues && !issues.includes('similar-evidence')) issues.push('similar-evidence');
        }
      }
    }
    siblings.push({ path, terms });
    topicsByHub.set(guide.parentHubSlug, siblings);
  }
  return { errors, quality };
}

export function topicPublication(guide: TopicGuide, quality: string[] | undefined, now: number) {
  if (guide.review !== 'approved' || !guide.verifiedBy?.trim() || !guide.publishedAt || !okDate(guide.publishedAt)
    || Date.parse(guide.publishedAt) > now) return 'private';
  return !quality || quality.length ? 'review' : 'public';
}

export function planTopicRelease(catalog: TopicCatalog, quality: Map<string, string[]>, start: string, dailyLimit: number) {
  if (!okDate(start) || !Number.isInteger(dailyLimit) || dailyLimit < 1) throw new Error('A timezone-aware start and positive daily limit are required.');
  const scheduled = new Map<string, number>();
  const releaseDay = (time: string) => new Date(Date.parse(time) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for (const guide of catalog.guides) {
    const path = topicGuidePath(guide.parentHubSlug, guide.slug);
    if (guide.publishedAt && topicPublication(guide, quality.get(path), Infinity) === 'public') {
      const day = releaseDay(guide.publishedAt);
      scheduled.set(day, (scheduled.get(day) ?? 0) + 1);
    }
  }
  let next = Date.parse(start);
  return catalog.guides.flatMap(guide => {
    const path = topicGuidePath(guide.parentHubSlug, guide.slug);
    if (guide.publishedAt || guide.review !== 'approved' || !guide.verifiedBy?.trim() || quality.get(path)?.length !== 0) return [];
    while ((scheduled.get(releaseDay(new Date(next).toISOString())) ?? 0) >= dailyLimit) next += 86_400_000;
    const publishedAt = new Date(next).toISOString();
    const day = releaseDay(publishedAt);
    scheduled.set(day, (scheduled.get(day) ?? 0) + 1);
    return [{ path, publishedAt }];
  });
}
