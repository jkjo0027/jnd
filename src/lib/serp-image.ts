import manifest from '@/content/serp-images.json';
import { normalizePathname } from './url-path';

type ImageRecord = { stem: string; jpg: string; webp: string; label: string; subject: string; note: string };
export function serpImage(path: string) {
  const record = (manifest as Record<string, ImageRecord>)[normalizePathname(path)];
  if (!record) return undefined;
  const cropped = /^(?:\/$|\/(?:평택|화성|수원|용인|areas|faq|cases)(?:\/|$))/u.test(normalizePathname(path));
  const crop = (variant: string) => `/images/serp-crops/${record.stem.split('/').at(-1)}-${record.jpg}-${variant}.jpg`;
  const jpg = record.stem + '.jpg?v=' + record.jpg;
  return { jpg, square: cropped ? crop('square-v2') : jpg, og: cropped ? crop('og') : jpg, ogHeight: cropped ? 630 : 900, webp: record.stem + '.webp?v=' + record.webp,
    alt: record.note + ' · ' + record.subject, fieldPhoto: record.note === '현장 사진', label: record.label };
}
