import 'server-only';
import type { Case } from '@/content/site-data';
import { newestCaseFirst, registeredCase } from '@/lib/case-order';
import { publishedCaseEntries } from './case-directory';

export type HomeCase = Pick<Case, 'kind' | 'img' | 'place' | 'title' | 'sym'> & { path: string; alt: string };

export async function recentHomeCases(existing: Case[]): Promise<HomeCase[]> {
  const fallback = existing.map(({ id, kind, img, place, title, sym }) => {
    const path = `/cases/${id}/`;
    return { ...registeredCase(path), path, kind, img, place, title, sym, alt: `${place} ${title}` };
  });
  const latest = (await publishedCaseEntries()).map(item => ({
    id: item.id, createdAt: item.createdAt, path: item.href, kind: item.kind, title: item.title,
    place: item.area === '지역 미공개' ? '' : item.area, sym: item.summary,
    img: item.photo || '/og.png', alt: item.photo ? item.photoAlt || item.title : '',
  }));
  const paths = new Set(latest.map(page => page.path));
  return [...latest, ...fallback.filter(page => !paths.has(page.path))].sort(newestCaseFirst);
}
