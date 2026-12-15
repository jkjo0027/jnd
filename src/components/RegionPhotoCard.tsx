import Link from 'next/link';
import { MAIN_PHONE } from '@/lib/site';
import { serpImage } from '@/lib/serp-image';

export default function RegionPhotoCard({ path, title, detail, priority }: { path: string; title: string; detail?: string; priority?: boolean }) {
  const image = serpImage(path);
  return <article className="region-photo"><Link href={path}>
    {image && <img width={priority ? 800 : 1200} height={priority ? 800 : 900} src={priority ? image.square : image.webp} alt={priority ? `${title} ${MAIN_PHONE}` : image.alt} loading="lazy" />}
    {priority ? <h3>{title}</h3> : <strong>{title}</strong>}
  </Link>{detail && <p>{detail}</p>}</article>;
}
