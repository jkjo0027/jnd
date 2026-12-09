import manifest from '@/content/serp-images.json';
import { normalizePathname } from './url-path';

type ImageRecord = { stem: string; jpg: string; webp: string; label: string; subject: string; note: string };
export function serpImage(path: string) {
  const record = (manifest as Record<string, ImageRecord>)[normalizePathname(path)];
  if (!record) return undefined;
  return { jpg: record.stem + '.jpg?v=' + record.jpg, webp: record.stem + '.webp?v=' + record.webp,
    alt: record.note + ' · ' + record.subject, fieldPhoto: record.note === '현장 사진', label: record.label };
}
