import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import { visibleTopicHubs } from '@/content/field-topics';
import { topicGuidePath, topicHubPath } from '@/lib/seo-quality-gate';
import { pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ hub: string }> };
const lookup = cache((hub: string) => visibleTopicHubs().find(entry => entry.slug === hub));

export async function generateMetadata({ params }: Props) {
  const hub = lookup((await params).hub);
  return hub ? pageMeta({ title: hub.title, description: hub.summary, path: topicHubPath(hub.slug) }) : {};
}

export default async function TopicHubPage({ params }: Props) {
  const hub = lookup((await params).hub);
  if (!hub) notFound();
  return <PublicShell><main className="page-narrow">
    <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '증상 가이드', path: '/guides/' }, { name: hub.title, path: topicHubPath(hub.slug) }]}/>
    <h1>{hub.title}</h1>
    <p className="lede">{hub.summary}</p>
    <ul>{hub.guides.map(guide => <li key={guide.slug}>
      <Link href={topicGuidePath(hub.slug, guide.slug)} prefetch={false}>{guide.title}</Link>
    </li>)}</ul>
  </main></PublicShell>;
}
