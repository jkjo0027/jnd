import { createHash } from 'node:crypto';

export const FINGERPRINT_VERSION = 2;

export function fingerprint(input: {
  title: string;
  description: string;
  text: string;
  images: { src: string; alt: string }[];
  links: string[];
}) {
  const images = [...new Set(input.images.map(({ src, alt }) => JSON.stringify([src, alt])))].sort();
  const links = [...new Set(input.links)].sort();
  return createHash('sha256').update(JSON.stringify({
    title: input.title, description: input.description, text: input.text, images, links,
  })).digest('hex');
}
