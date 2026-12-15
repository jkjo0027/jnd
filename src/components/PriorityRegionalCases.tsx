import Link from 'next/link';
import { liveByType } from '@/lib/server/content';
import { priorityCaseLocation, priorityRegionName } from '@/lib/priority-regions';

export default async function PriorityRegionalCases({ path }: { path: string }) {
  const region = priorityRegionName(path);
  if (!region) return null;
  const newest = (await liveByType('case').catch(() => []))
    .flatMap(page => {
      const place = priorityCaseLocation(page);
      return place?.region.name === region ? [{ page, place }] : [];
    })
    .sort((a, b) => (b.page.publishedAt || b.page.createdAt).localeCompare(a.page.publishedAt || a.page.createdAt));
  const exact = newest.filter(item => item.place.path === path);
  const isHub = newest.some(item => item.place.region.hub === path);
  const chosen = (exact.length ? exact : newest).slice(0, 3);
  if (!chosen.length) return null;
  return <section aria-label="최근 등록한 사례">
    <h2>{isHub || exact.length > 0 ? '최근 등록한 사례' : `${region} 권역의 참고 사례`}</h2>
    <ul>{chosen.map(({ page, place }) => <li key={page.id}>
      <Link href={page.path}>{page.title}</Link>
      {place.path && <span> · {place.path.split('/')[2].replace(/^동탄구-/u, '')}</span>}
    </li>)}</ul>
  </section>;
}
