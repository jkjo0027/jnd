import 'server-only';
import type { Case } from '@/content/site-data';
import { liveByType, type AuthoredPage, type CaseKind } from './content';
import { srcOf } from './uploads';

export type HomeCase = Pick<Case, 'kind' | 'img' | 'place' | 'title' | 'sym'> & { path: string; alt: string };

function caseKind(page: AuthoredPage): CaseKind {
  if (page.caseKind === 'install' || page.caseKind === 'repair') return page.caseKind;
  // Older publications have no category. Prefer explicit installation wording,
  // then use the title to recognize repair work.
  if (/신규\s*설치|신설|자동문으로\s*교체/.test(page.title)) return 'install';
  if (/수리|고장|점검|오작동|정비/.test(page.title)) return 'repair';
  return /설치/.test(page.title) ? 'install' : 'repair';
}

export async function recentHomeCases(existing: Case[]): Promise<HomeCase[]> {
  const fallback = existing.map(({ id, kind, img, place, title, sym }) => ({
    path: `/cases/${id}/`, kind, img, place, title, sym, alt: `${place} ${title}`,
  }));
  try {
    const published = (await liveByType('case')).sort((a, b) =>
      (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt) || b.id.localeCompare(a.id));
    const latest = published.map((page): HomeCase => {
      const photos = page.photos.filter((photo) => photo.sizes.length > 0);
      const cover = photos.find((photo) => photo.cover) || photos[0];
      return {
        path: page.path, kind: caseKind(page), title: page.title,
        place: page.fields.place, sym: page.fields.sym || page.summary,
        img: cover ? srcOf(cover, 480) : '/og.png', alt: cover ? cover.alt || page.title : '',
      };
    });
    const paths = new Set(latest.map((page) => page.path));
    return [...latest, ...fallback.filter((page) => !paths.has(page.path))];
  } catch {
    console.error('Could not load published home cases');
    return fallback;
  }
}
