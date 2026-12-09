import { facilityNotesForSectors } from './district-service';
import geography from './gyeonggi-legal.json';

export interface LegalPlace {
  code: string;
  gu: string;
  name: string;
  slug: string;
  admins: string[];
  count: number;
  sectors: { name: string; count: number }[];
  roads: {
    name: string;
    numbers: string[];
    kind: string[];
    businesses: number;
    buildings: number;
    shared?: { number: string; count: number; sectors: string[] };
  }[];
}

const cities: Record<string, LegalPlace[] | undefined> = geography;
export const legalPlaces = (city: string) => cities[city] ?? [];

export const legalPlacesInDistrict = (city: string, district: string) =>
  legalPlaces(city).filter(place => place.admins.includes(district));

export function legalFacilityNotes(place: LegalPlace) {
  return facilityNotesForSectors(place.sectors.map(sector => sector.name));
}

export function legalLead(city: string, place: LegalPlace) {
  const address = [city, place.gu, place.name].filter(Boolean).join(' ');
  const district = place.admins.join('·');
  const road = place.roads[0];
  if (!road) return `${address} 자동문 수리·설치 상담은 ${district} 출장 안내와 연결됩니다. 접수할 때 도로명주소와 수리가 필요한 출입구를 알려 주세요.`;
  const facility = legalFacilityNotes(place)[0]?.note.title;
  const location = [road.name, road.numbers[0]].join(' ');
  return `${address} 자동문 수리·설치 안내입니다. ${location} 등 도로명주소로 현장을 찾고, ${facility ? facility + '의 ' : ''}출입구에 맞는 점검·실측 항목을 확인하세요.`;
}
