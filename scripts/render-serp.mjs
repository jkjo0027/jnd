import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const ledger = JSON.parse(await readFile('data/registry/publication-ledger.json','utf8'));
const config = await readFile('src/lib/site.ts','utf8');
const setting = key => {
  const value = config.match(new RegExp("export const " + key + " = '([^']+)';"))?.[1];
  if (!value) throw Error('Missing verified site setting ' + key);
  return value;
};
const brand = setting('BRAND'), phone = setting('MAIN_PHONE');
const fontfile = resolve('node_modules/pretendard/dist/public/static/alternative/Pretendard-Bold.ttf');
const phoneFontfile = resolve('node_modules/pretendard/dist/public/static/alternative/Pretendard-Black.ttf');
const hash = b => createHash('sha256').update(b).digest('hex');
const previous = await readFile('src/content/serp-images.json','utf8').then(JSON.parse).catch(() => ({}));
const recipeHash = hash(Buffer.concat([
  Buffer.from((await readFile(new URL(import.meta.url),'utf8')).replaceAll('\r\n','\n')),
  await readFile(fontfile),
  await readFile(phoneFontfile),
]));
const sourceHashes = new Map();
const parts = new Map(JSON.parse(await readFile('src/content/parts-catalog.json','utf8')).map(p => [p.id,p]));
const fieldLabels = JSON.parse(await readFile('src/content/field-card-titles.json','utf8'));
const cases = {
  c1:['yongin-yangji-wireless-switch-replacement.webp','용인 양지읍 무선스위치 교체 현장'],
  c2:['seoul-geumcheon-safety-sensor-lens-replacement.webp','서울 금천구 안전센서 교체 현장'],
  c3:['seoul-yongsan-autodoor-controller-replacement.webp','서울 용산구 제어기 교체 현장'],
  c4:['hwaseong-dongtan-autodoor-card-reader-installation.webp','화성 동탄 카드리더기 연동 자동문 설치 현장'],
  c5:['seongnam-office-double-sliding-door-installation.webp','성남 사무실 이중슬라이딩 자동문 설치 현장'],
  c6:['anyang-storefront-sliding-door-conversion.webp','안양 상가 유리문 슬라이딩 자동문 교체 현장'],
  c7:['gwangju-gyeonggi-retail-autodoor-installation.webp','경기광주 주택상가 자동문 설치 현장'],
  c8:['hwaseong-church-sliding-door-conversion.webp','화성 교회 강화도어 자동문 교체 현장'],
};
const examples = [
  [/스위치|버튼|무선/, 'photo-02.jpg', 'SD 무선스위치'],
  [/센서|감지|안전빔/, 'photo-03.jpg', 'TC-500 상부센서'],
  [/.*/s, 'photo-01.jpg', 'SD-2000 오퍼레이터'],
];
function photoFor(path, label) {
  const sourceCase = /^\/cases\/(c[1-8])\/$/.exec(path)?.[1] ?? ({'/용인/':'c1','/용인/양지읍/':'c1'})[path];
  if (sourceCase) return {file: cases[sourceCase][0], subject: cases[sourceCase][1], note: '현장 사진', evidence: 'docs/owner-approvals.md #12 / '+sourceCase};
  const [,file,subject] = examples.find(([test])=>test.test(label));
  return {file, subject, note:'장비 예시', evidence:'업체 제공 사이트 시안 · reference/jnd_handoff/site/assets/photos/manifest.json'};
}
const layers = new Map(), backgrounds = new Map();
async function layer(str, size, top, { color = '#ffffff', weight = 'Bold', maxWidth = 544, centerY = false } = {}) {
  const key = [str,size,color,weight,maxWidth].join('|');
  if(!layers.has(key)) layers.set(key,(async()=>{
    const escaped = str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const text = {text:'<span foreground="'+color+'">'+escaped+'</span>',
      font:'Pretendard '+weight+' '+size, fontfile:weight === 'Black' ? phoneFontfile : fontfile,rgba:true};
    let {data,info} = await sharp({text}).png().toBuffer({resolveWithObject:true});
    if(info.width>maxWidth) ({data,info} = await sharp(data).resize({width:maxWidth}).png().toBuffer({resolveWithObject:true}));
    return {input:data,left:Math.floor((1200-info.width)/2),height:info.height,width:info.width};
  })());
  const {input,left,width,height} = await layers.get(key);
  if (centerY) top -= Math.floor(height / 2);
  if(left<320 || left+width>880 || top<190 || top+height>710) throw Error('Unsafe crop: '+str);
  return {input,left,top};
}
// Keep the number and its solid background inside the centered thumbnail crop.
const phoneBadge = {
  input: Buffer.from('<svg width="544" height="116" xmlns="http://www.w3.org/2000/svg"><rect width="544" height="116" rx="16" fill="#ffe36e"/></svg>'),
  left: 328,
  top: 485,
};
function titleLines(r) {
  if(r.path==='/') return ['자동문 설치·수리','서울·경기 출장'];
  const pair = r.path.match(/^\/equipment\/compare\/(\d+)-(\d+)\/$/);
  if(pair){
    const labels=pair.slice(1).map(id=>{
      const part=parts.get(id);
      if(!part) throw Error('Missing catalogue part '+id);
      return part.models[0] || part.title.replace(part.brand,'').trim();
    });
    return labels;
  }
  let title=(fieldLabels[r.path] || r.primaryIntent).split(/\s(?:—|×|\()/)[0].trim();
  const words=title.split(/\s+/u), lines=[''];
  for(const word of words){
    const last=lines.length-1;
    if((lines[last]+' '+word).trim().length>14 && lines[last]){
      if(lines.length===2) break;
      lines.push(word);
    }else lines[last]=(lines[last]+' '+word).trim();
  }
  return lines;
}
async function render(r){
  const lines=titleLines(r), photo=photoFor(r.path,r.primaryIntent);
  if(!sourceHashes.has(photo.file)) sourceHashes.set(photo.file,hash(await readFile('public/photos/'+photo.file)));
  const inputHash = hash(JSON.stringify([recipeHash,sourceHashes.get(photo.file),photo,lines,brand,phone]));
  const old = previous[r.path];
  if(old?.inputHash===inputHash){
    const valid = await Promise.all(['jpg','webp'].map(async ext => {
      try {return hash(await readFile('public'+old.stem+'.'+ext)).slice(0,16)===old[ext];}catch{return false;}
    }));
    if(valid.every(Boolean)) return [r.path,old];
  }
  if(!backgrounds.has(photo.file)) backgrounds.set(photo.file,sharp('public/photos/'+photo.file).rotate().resize(1200,900,{fit:'cover'}).composite([{input:Buffer.from('<svg width="1200" height="900"><rect width="1200" height="900" fill="#091422" opacity=".68"/></svg>')}]).png().toBuffer());
  const overlays=await Promise.all([
    layer(brand,43,257,{ color:'#f9da63' }),
    ...lines.map((v,i)=>layer(v,55,324+i*68)),
    phoneBadge,
    layer(phone,120,543,{ color:'#08111e', weight:'Black', maxWidth:508, centerY:true }),
    layer(photo.note,25,632),
  ]);
  const base=sharp(await backgrounds.get(photo.file)).composite(overlays);
  const [jpg,webp]=await Promise.all([base.clone().jpeg({quality:80}).toBuffer(),base.clone().webp({quality:77,effort:2}).toBuffer()]);
  const group=r.type, slug=hash(r.path).slice(0,16), stem='/images/serp/'+group+'/'+slug;
  await mkdir('public/images/serp/'+group,{recursive:true});
  await Promise.all([writeFile('public'+stem+'.jpg',jpg),writeFile('public'+stem+'.webp',webp)]);
  return [r.path,{stem,inputHash,jpg:hash(jpg).slice(0,16),webp:hash(webp).slice(0,16),label:lines.join(' '),source:'/photos/'+photo.file,subject:photo.subject,note:photo.note,evidence:photo.evidence}];
}
const rows=ledger.records.filter(r=>r.contentStatus==='PUBLISHED' && r.indexPolicy==='index' && r.indexEligibility);
const output=[];
for(let i=0;i<rows.length;i+=4) output.push(...await Promise.all(rows.slice(i,i+4).map(render)));
await writeFile('src/content/serp-images.json',JSON.stringify(Object.fromEntries(output))+'\n');
console.log('Verified safe text bounds for '+rows.length+' JPEG/WebP pairs.');
