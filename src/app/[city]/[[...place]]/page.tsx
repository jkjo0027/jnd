import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import RegionalConsultation, { consultationQuestions } from '@/components/RegionalConsultation';
import RegionPageView, { pinnedPhone } from '@/components/RegionPage';
import { composeRegionPage } from '@/content/gen/compose';
import { gyeonggiFieldwork, gyeonggiSearchTopic } from '@/content/gyeonggi-fieldwork';
import { gyeonggiCityBySlug, gyeonggiCityPath } from '@/content/gyeonggi-paths';
import { neighborhoodPath, neighborhoodsFor, sameGroupNeighborhoods } from '@/content/local-neighborhoods';
import { publicCases } from '@/lib/gate';
import { isPublicPath, publicRecords } from '@/lib/registry';
import { pageMeta } from '@/lib/seo';
import { districtsFor, facilityNotes } from '@/content/district-service';
import { legalPlaces, legalFacilityNotes } from '@/content/legal-places';
import { regionalServiceEvidence } from '@/content/regional-service-evidence';

type Route = { city: string; place?: string[] };
export const dynamicParams = false;

export function generateStaticParams() {
  return [...gyeonggiCityBySlug.entries()].flatMap(([city, region]) => [
    { city, place: [] },
    ...Array.from(new Set([...legalPlaces(city).map(p => p.slug), ...neighborhoodsFor(region.regionId).map(p => p.name), ...districtsFor(region.regionId).map(p => p.name)]), name => ({ city, place: [name] })),
  ].filter(route => resolveRoute(route)));
}

function resolveRoute({ city, place = [] }: Route) {
  const region = gyeonggiCityBySlug.get(decodeURIComponent(city));
  if (!region || place.length > 1) return null;
  const cityPath = gyeonggiCityPath(region.regionId)!;
  const slug = place[0] && decodeURIComponent(place[0]);
  const local = neighborhoodsFor(region.regionId).find(r => r.name === slug);
  const district = districtsFor(region.regionId).find(d => d.name === slug);
  const legal = legalPlaces(region.label).find(p => p.slug === slug);
  if (slug && !local && !district && !legal) return null;
  const path = slug ? neighborhoodPath(cityPath, slug) : cityPath;
  return isPublicPath(path) ? { region, cityPath, local, district, legal, path, slug } : null;
}

function localityInfo(result: NonNullable<ReturnType<typeof resolveRoute>>) {
  const { region, local, district, legal, path } = result;
  const name = legal?.name ?? local?.name ?? district?.name ?? region.name;
  const gu = legal?.gu || district?.gu || (local?.group.endsWith('구') ? local.group : '');
  const label = [region.name, gu !== name ? gu : '', name].filter(Boolean).join(' ');
  const evidence = regionalServiceEvidence(path);
  const notes = legal ? legalFacilityNotes(legal) : district ? facilityNotes(district) : [];
  const note = notes[0]?.note;
  const repair = evidence
    ? { question: evidence.question, answer: evidence.answer }
    : local ? { question: `${name} ${local.site}의 자동문 수리를 어떻게 상담하나요?`, answer: local.repair || local.answer }
      : note ? { question: `${name} ${note.title} 자동문 수리는 무엇을 확인하나요?`, answer: note.repair } : undefined;
  const roads = (legal?.roads ?? district?.roads ?? []).slice(0, 2).map(road => road.name).join('·');
  const lead = `${label} 자동문 수리·설치 출장 안내입니다. ${local?.site || note?.title ? `${local?.site || note?.title} 등 출입구의 고장과 교체를 상담합니다.` : '현장 위치와 출입구 상황에 맞춰 방문 일정을 안내합니다.'}`;
  const areaAddress = legal?.admins.length ? `${legal.admins.join('·')} 관할의 ${name}`
    : district?.legal.length ? `${name}의 ${district.legal.slice(0, 3).join('·')} 일대` : label;
  const address = `${areaAddress}에서 출장 상담을 받습니다. ${roads ? `${roads} 일대처럼 도로명과 해당 출입구 위치를` : '현장 주소와 사용 중인 자동문 증상을'} 알려 주세요. 방문 가능 일정을 확인해 드려요.`;
  const questions = consultationQuestions(name, repair, address);
  const second = notes[1]?.note;
  if (local) {
    // Keep the reference page's FAQ without its separate preparation and technical sections.
    questions[1] = { question: `${name}의 ${local.site} 수리는 무엇부터 확인하나요?`, answer: local.repair || local.answer };
    questions[2] = { question: `${name}에서 설치·교체를 상담할 때 무엇을 알려야 하나요?`, answer: local.install };
  } else if (second) {
    questions[2] = { question: `${name} ${second.title} 자동문에서 증상이 생기면 어떻게 접수하나요?`, answer: second.repair };
  } else if (note) {
    questions[2] = { question: `${name} ${note.title} 상담 시 어떤 현장 사진이 필요한가요?`, answer: note.install };
  }
  return { name, label, title: `${label} 자동문 수리·설치`, lead, questions };
}

export async function generateMetadata({ params }: { params: Promise<Route> }): Promise<Metadata> {
  const result = resolveRoute(await params);
  if (!result) return {};
  const { region, local, path, slug } = result;
  const matchingPhoto = publicCases().find(c => c.regionId === region.regionId && (!slug || local?.cases.includes(c.id)));
  const image = matchingPhoto ? { src: matchingPhoto.img, alt: `${matchingPhoto.place} ${matchingPhoto.title}` } : undefined;
  if (slug) {
    const info = localityInfo(result);
    return pageMeta({ title: info.title, description: info.lead, descriptionContext: info.questions.map(q => q.answer), path, image });
  }
  const page = composeRegionPage(region.regionId, 'repair');
  if (!page) return {};
  const topic = gyeonggiSearchTopic[region.regionId];
  return pageMeta({
    title: topic ? `${region.label} 자동문 수리·설치 · ${topic} | 제이앤디시스템` : page.title,
    description: gyeonggiFieldwork[region.regionId]?.summary ?? page.description,
    descriptionContext: [page.lead, page.region.access], path, image,
  });
}

export default async function KoreanRegionRoute({ params }: { params: Promise<Route> }) {
  const result = resolveRoute(await params);
  if (!result) notFound();
  const { region, cityPath, local, district, legal, path, slug } = result;
  await connection();
  if (!slug) {
    const page = composeRegionPage(region.regionId, 'repair');
    if (!page) notFound();
    return <RegionPageView g={page} />;
  }
  const info = localityInfo(result);
  const candidates = [
    ...sameGroupNeighborhoods(region.regionId, local?.name || '').map(p => ({ name: p.name, href: neighborhoodPath(cityPath, p.name) })),
    ...legalPlaces(region.label).filter(p => p.slug !== slug && (
      legal ? p.admins.some(admin => legal.admins.includes(admin)) : p.admins.includes(district?.name || slug)
    )).map(p => ({ name: p.name, href: neighborhoodPath(cityPath, p.slug) })),
    ...publicRecords().filter(p => p.path.startsWith(cityPath) && p.path.split('/').length === 4)
      .map(p => ({ name: p.path.split('/')[2], href: p.path })),
  ];
  const related = [...new Map(candidates.filter(p => p.href !== path && isPublicPath(p.href)).map(p => [p.href, p])).values()].slice(0, 6);
  return <RegionalConsultation path={path} name={info.name} title={info.title} lead={info.lead}
    serviceArea={`경기도 ${info.label}`} phone={pinnedPhone(region.regionId)}
    crumbs={[{ name: '홈', path: '/' }, { name: '경기도 출장 지역', path: '/areas/gyeonggi/' }, { name: region.label, path: cityPath }, { name: info.name, path }]}
    questions={info.questions} ids={local?.cases} referencePath={cityPath} referenceName={region.label}
    related={related} parent={{ name: `${region.label} 전체 읍·면·동`, href: cityPath + '#neighborhoods' }} />;
}
