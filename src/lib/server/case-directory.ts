import 'server-only';
import { cache } from 'react';
import { areaCasePath, publicAreaCases } from '@/content/area-records';
import { branchCasePath, casePartGroups, publicBranchCases } from '@/content/branch-cases';
import { gyeonggiRegionForCase } from '@/content/gyeonggi-fieldwork';
import { partGroups } from '@/content/parts';
import { publicCases } from '@/lib/gate';
import { publicCaseResult } from '@/lib/content-body';
import { authoredCaseLocation, caseRegionLocation } from '@/lib/case-regions';
import { newestCaseFirst, registeredCase } from '@/lib/case-order';
import { liveByType, type AuthoredPage, type CaseKind } from './content';
import { srcOf } from './uploads';

export type CaseEntry = ReturnType<typeof caseRegionLocation> & ReturnType<typeof registeredCase> & {
  href: string; title: string; summary: string; result?: string; kind: CaseKind;
  topic?: string; serviceIds?: string[]; photo?: string; photoAlt?: string; service?: string;
};

export function authoredCaseKind(page: AuthoredPage): CaseKind {
  if (page.caseKind === 'install' || page.caseKind === 'repair') return page.caseKind;
  if (/신규\s*설치|신설|자동문으로\s*교체/.test(page.title)) return 'install';
  if (/수리|고장|점검|오작동|정비/.test(page.title)) return 'repair';
  return /설치/.test(page.title) ? 'install' : 'repair';
}

const partTopics = [
  { service: 'sensor', topic: '센서', test: /센서|감지|안전빔/u },
  { service: 'switch', topic: '스위치', test: /무선터치|스위치|누름버튼|수신기/u },
  { service: 'keypad', topic: '번호키', test: /번호키|카드리더기|리더기|출입통제/u },
  { service: 'motor', topic: '모터·컨트롤러', test: /모터|컨트롤(?:러)?|제어기|오퍼레이터|구동기/u },
];

export function authoredCaseEntry(page: AuthoredPage): CaseEntry {
  const photos = page.photos.filter(photo => photo.sizes.length > 0);
  const cover = photos.find(photo => photo.cover) ?? photos[0];
  const kind = authoredCaseKind(page);
  const topics = partTopics.filter(item => item.test.test(`${page.title} ${page.fields.act ?? ''}`));
  const topic = topics[0] ?? partTopics.find(item => item.test.test(page.fields.sym ?? ''));
  return {
    ...authoredCaseLocation(page), id: page.id, createdAt: page.createdAt, href: page.path, title: page.title,
    summary: page.summary, result: publicCaseResult(page.fields.res || '') || undefined, kind,
    topic: topic?.topic ?? (kind === 'install' ? '설치' : undefined), service: topic?.service ?? kind, serviceIds: [...new Set([kind, ...topics.map(item => item.service), ...(topic ? [topic.service] : [])])],
    photo: cover ? srcOf(cover, 480) : undefined, photoAlt: cover?.alt,
  };
}

const seoulCaseDistricts: Record<string, string> = {
  'seongbuk-villa-operator-guide-safety': '성북구',
  'seocho-obscured-safety-sensor': '서초구',
};

const originals = (): CaseEntry[] => [
  ...publicCases().map(c => {
    const href = `/cases/${c.id}/`;
    const location = authoredCaseLocation({ title: c.place, region: { rid: c.regionId } });
    return { ...caseRegionLocation(c.regionId, c.area), ...(location.areaHref ? location : {}), ...registeredCase(href), href,
      title: `${c.place} ${c.title}`, kind: c.kind, topic: c.svcT, service: c.svc, summary: c.sym, result: c.res, photo: c.img };
  }),
  ...publicAreaCases().map(c => {
    const href = areaCasePath(c.slug);
    return { ...caseRegionLocation(c.rid), ...registeredCase(href), href, title: c.title,
      kind: c.kind, topic: '자동문 설치', summary: c.summary };
  }),
  ...publicBranchCases.map(c => {
    const href = branchCasePath(c.slug);
    const rid = gyeonggiRegionForCase(c.slug);
    const district = seoulCaseDistricts[c.slug];
    const title = district ? `서울 ${district} ${c.title}` : c.title;
    const location = authoredCaseLocation({ title, region: rid ? { rid } : undefined });
    const part = casePartGroups[c.category] ?? c.category;
    return { ...location, ...registeredCase(href, c.posted), href,
      title: c.title, kind: c.kind === 'install' ? 'install' as const : 'repair' as const,
      topic: partGroups[part]?.title, summary: c.summary, result: c.result, service: part === 'controller' ? 'motor' : part };
  }),
];

export const publishedCaseEntries = cache(async () => {
  const live = await liveByType('case').catch(() => []);
  return live.map(authoredCaseEntry).sort(newestCaseFirst);
});

export const caseDirectory = cache(async () => {
  const byHref = new Map(originals().map(item => [item.href, item]));
  for (const item of await publishedCaseEntries()) byHref.set(item.href, item);
  return [...byHref.values()].sort(newestCaseFirst);
});

export function selectRegionalCases(cases: CaseEntry[], { path, rid, service, ids = [] }: {
  path?: string; rid?: string; service?: string; ids?: string[];
}) {
  return cases.filter(item => {
    const matches = ids.includes(item.id) || (rid ? item.regionId === rid : !!path
      && (item.placePath === path || item.areaHref === path || item.parentPaths?.includes(path)));
    if (!matches) return false;
    if (service === 'install') return item.kind === 'install';
    return !service || service === 'repair' || item.service === service || !!item.serviceIds?.includes(service);
  });
}
