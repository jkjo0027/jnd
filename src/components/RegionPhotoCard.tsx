import Link from 'next/link';
import { serpImage } from '@/lib/serp-image';

export default function RegionPhotoCard({ path, title, detail }: { path: string; title: string; detail?: string }) {
  const image = serpImage(path);
  return <article className="region-photo"><Link href={path}>
    {image && <img width={1200} height={900} src={image.webp} alt={image.alt} loading="lazy" />}
    <strong>{title}</strong>
  </Link>{detail && <p>{detail}</p>}</article>;
}
