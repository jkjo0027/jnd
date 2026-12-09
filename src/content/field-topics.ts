import raw from '../../data/seo/field-topics.json';
import type { TopicCatalog } from '@/types/pseo';
import { inspectTopicCatalog, topicGuidePath, topicPublication } from '@/lib/seo-quality-gate';
import { isPublic, ledger, recordByPath } from '@/lib/registry';

const catalog = raw as unknown as TopicCatalog;
const canCite = (path: string) => {
  const record = recordByPath(path);
  return record?.type === 'case' && record.indexPolicy === 'index' && isPublic(record);
};
const checks = inspectTopicCatalog(catalog, ledger.map(record => ({
  path: record.path, title: record.primaryIntent, intent: record.primaryIntent,
})), canCite);

export function visibleTopics(now = Date.now()) {
  if (checks.errors.length) return [];
  return catalog.guides.filter(guide => topicPublication(guide, checks.quality.get(topicGuidePath(guide.parentHubSlug, guide.slug)), now) === 'public');
}

export function visibleTopicHubs(now = Date.now()) {
  const guides = visibleTopics(now);
  return catalog.hubs.flatMap(hub => {
    const children = guides.filter(guide => guide.parentHubSlug === hub.slug);
    return children.length ? [{ ...hub, guides: children }] : [];
  });
}

export function topicByPath(hub: string, slug: string, now = Date.now()) {
  if (checks.errors.length) return null;
  const parent = catalog.hubs.find(item => item.slug === hub);
  const guide = catalog.guides.find(item => item.parentHubSlug === hub && item.slug === slug);
  if (!parent || !guide) return null;
  const status = topicPublication(guide, checks.quality.get(topicGuidePath(hub, slug)), now);
  if (status === 'private') return null;
  const publicGuides = visibleTopics(now).filter(item => item.parentHubSlug === hub && item.slug !== slug);
  const related = [
    ...guide.relatedSpokeSlugs.flatMap(key => publicGuides.filter(item => item.slug === key)),
    ...publicGuides.filter(item => !guide.relatedSpokeSlugs.includes(item.slug)),
  ].slice(0, 6);
  return { parent, guide, related, status };
}
