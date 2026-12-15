import sharp from 'sharp';
import { mkdir, readFile, stat } from 'node:fs/promises';

const manifest = JSON.parse(await readFile('src/content/serp-images.json', 'utf8'));
const records = Object.entries(manifest).filter(([path]) =>
  /^(?:\/$|\/(?:평택|화성|수원|용인|areas|faq|cases)(?:\/|$))/u.test(path));
for (let i = 0; i < records.length; i += 8) {
  await Promise.all(records.slice(i, i + 8).map(async ([, { stem, jpg }]) => {
    const file = `public${stem}.jpg`;
    const name = stem.split('/').at(-1);
    const directory = 'public/images/serp-crops';
    await mkdir(directory, { recursive: true });
    const variants = [
      [`${directory}/${name}-${jpg}-og.jpg`, { left: 0, top: 135, width: 1200, height: 630 }, 1200],
      [`${directory}/${name}-${jpg}-square-v2.jpg`, { left: 275, top: 125, width: 650, height: 650 }, 800],
    ];
    await Promise.all(variants.map(async ([output, crop, width]) => {
      if (await stat(output).catch(() => null)) return;
      await sharp(file).extract(crop).resize({ width }).jpeg({ quality: 86 }).toFile(output);
    }));
  }));
}
console.log(`Prepared ${records.length} pairs of square and landscape search images.`);
