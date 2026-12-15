import sharp from 'sharp';
import path from 'node:path';
import { liveByPath } from '@/lib/server/content';
import { priorityCaseLocation } from '@/lib/priority-regions';
import { MAIN_PHONE, BRAND } from '@/lib/site';

export const runtime = 'nodejs';

const fontfile = path.join(process.cwd(), 'node_modules/pretendard/dist/public/static/alternative/Pretendard-Black.ttf');
const escaped = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
async function textLayer(value: string, color: string, size: number, width: number, center: number, maxWidth = 575) {
  let { data, info } = await sharp({ text: {
    text: `<span foreground="${color}">${escaped(value)}</span>`,
    font: `Pretendard Black ${size}`, fontfile, rgba: true,
  } }).png().toBuffer({ resolveWithObject: true });
  if (info.width > maxWidth) {
    ({ data, info } = await sharp(data).resize({ width: maxWidth }).png().toBuffer({ resolveWithObject: true }));
  }
  return { input: data, left: Math.floor((width - info.width) / 2), top: Math.floor(center - info.height / 2) };
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  if (!/^cs-\d{8}-[a-f0-9]{8}$/u.test(id) || !['og.png', 'square.png'].includes(file)) {
    return new Response(null, { status: 404 });
  }
  const page = await liveByPath(`/cases/${id}/`);
  if (!page || page.type !== 'case') return new Response(null, { status: 404 });
  const [width, height] = file === 'og.png' ? [1200, 630] : [800, 800];
  const location = priorityCaseLocation(page);
  const place = location?.path?.split('/')[2].replace(/^동탄구-/u, '') || location?.region.name || '시공사례';
  const center = height / 2;
  const overlays = await Promise.all([
    textLayer(BRAND, '#ffffff', 42, width, center - 145),
    textLayer(`${place} 자동문`, '#c2ecfb', 63, width, center - 58),
    textLayer(MAIN_PHONE, '#ffe36e', 120, width, center + 70, file === 'og.png' ? 572 : 620),
  ]);
  const image = await sharp({ create: { width, height, channels: 3, background: '#0b1626' } })
    .composite(overlays).png().toBuffer();
  return new Response(Uint8Array.from(image), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' },
  });
}
