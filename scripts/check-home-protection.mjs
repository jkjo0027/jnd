import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const {parse} = createRequire(import.meta.url)('next/dist/compiled/node-html-parser');
const normalize = s => s.replace(/\s+/gu,' ').trim();
const mode=process.argv[2], source=process.argv[3];
const html = source.startsWith('http') ? await (async()=>{
 const r=await fetch(source);assert.equal(r.status,200);return r.text();
})() : await readFile(source,'utf8');
const doc=parse(html);
const text = selector => doc.querySelectorAll(selector).map(e=>normalize(e.structuredText));
const links=doc.querySelectorAll('a[href]').map(e=>{
 const parents=[];
 for(let p=e.parentNode;p?.rawTagName;p=p.parentNode) parents.push([p.rawTagName,p.getAttribute('class')??'']);
 return {label:normalize(e.structuredText),href:e.getAttribute('href'),parents};
});
const entry={title:text('title'),heading:text('h1'),description:doc.querySelector('meta[name="description"]').getAttribute('content'),
 canonical:doc.querySelector('link[rel="canonical"]').getAttribute('href'),paragraphs:text('main p').slice(0,8),
 menu:links.filter(e=>e.parents.some(([tag])=>tag==='header')),linkCount:links.length,
 linkDigest:createHash('sha256').update(JSON.stringify(links)).digest('hex')};
const fixture='tests/fixtures/production-home.json';
if(mode==='--capture') await writeFile(fixture,JSON.stringify(entry,null,2)+'\n');
else { assert.deepEqual(entry,JSON.parse(await readFile(fixture,'utf8')));console.log('PASS: protected title, headings, paragraphs, meta, menu order, link hierarchy and '+links.length+' original links'); }
