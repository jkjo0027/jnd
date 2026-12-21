import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import RegionalConsultation, { consultationQuestions } from '@/components/RegionalConsultation';
import { pinnedPhone } from '@/components/RegionPage';
import { coverageAreaByPath } from '@/lib/coverage-areas';
import { cityLink, guLink, placeLink } from '@/lib/links';
import { MAIN_PHONE } from '@/lib/site';
import { pageMeta } from '@/lib/seo';
import { priorityLocalities } from '@/lib/priority-localities';
import { isPublicPath } from '@/lib/registry';
import { SEOUL_GU_RID } from '@/content/site-data';

type Params = { segments: string[] };
function resolve(segments: string[]) {
  return coverageAreaByPath('/areas/coverage/' + segments.map(segment => decodeURIComponent(segment)).join('/') + '/');
}
function info(area: NonNullable<ReturnType<typeof resolve>>) {
  const label = [area.city.c, area.group === '전체' ? '' : area.group, area.place].filter(Boolean).join(' ');
  return { title: label + ' 자동문 수리·설치', lead: label + ' 자동문 출장 상담 안내입니다. 현장 위치와 작업 범위를 확인한 뒤 방문 가능 일정을 안내합니다.' };
}
export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const area = resolve((await params).segments);
  if (!area) return {};
  const { title, lead } = info(area);
  if (isPublicPath(area.path)) return pageMeta({ title, description: lead, path: area.path });
  // These consultation routes are available to visitors while only approved registry pages are indexed.
  return { ...pageMeta({ title, description: lead, path: area.path, noindex: true }), robots: { index: false, follow: true } };
}
export default async function CoveragePage({ params }: { params: Promise<Params> }) {
  const area = resolve((await params).segments);
  if (!area) notFound();
  const { city, group, place, path, cityPath, groupPath, name } = area;
  const { title, lead } = info(area);
  const crumbs = [{name:'홈',path:'/'},{name:'출장 지역',path:'/areas/'}];
  if (path !== cityPath) crumbs.push({name:city.c,path:cityPath});
  if (place && groupPath && groupPath !== cityPath && groupPath !== path) crumbs.push({name:group!,path:groupPath});
  crumbs.push({name,path});
  const official = !place && group ? Object.entries(priorityLocalities(city.c.replace(/시$/u, ''))).filter(([, value]) => value.gu === group).map(([name]) => ({ name, href: placeLink(city, group, name).href })) : [];
  const related = [...new Map([...official, ...city.gus.flatMap(g => {
    if (group && g.g !== group) return [];
    const gu = g.g === '전체' ? [] : [{name:g.g,href:guLink(city,g.g).href}];
    return [...gu, ...g.d.map(name => ({name,href:placeLink(city,g.g,name).href}))];
  })].filter(link => link.href !== path).map(link => [link.href, link])).values()];
  const parent = place || group ? { name: city.c + ' 전체 출장 지역', href: cityLink(city).href } : undefined;
  const phone = city.regionId ? pinnedPhone(city.regionId) : city.p === '서울' && group && SEOUL_GU_RID[group]
    ? pinnedPhone(SEOUL_GU_RID[group]) : MAIN_PHONE;
  return <RegionalConsultation path={path} name={name} title={title} lead={lead} serviceArea={title.replace(' 자동문 수리·설치','')}
    phone={phone} crumbs={crumbs} questions={consultationQuestions(name, undefined, official.length ? `${name} 관할 ${official.filter(link => isPublicPath(link.href)).slice(0, 5).map(link => link.name).join('·')} 등을 포함한 지역의 출장 상담을 받습니다. 아래 지역별 안내에서 위치와 관련 작업 사례를 확인해 주세요.` : undefined)}
    referencePath={cityPath} referenceName={city.c}
    related={related} parent={parent} />;
}
export const dynamic = 'force-dynamic';
