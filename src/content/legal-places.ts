import geography from './gyeonggi-legal.json';

export interface LegalPlace {
  code: string;
  gu: string;
  name: string;
  slug: string;
  admins: string[];
  count: number;
  sectors: string[];
  roads: { name: string; numbers: string[]; kind: string[] }[];
}

const cities: Record<string, LegalPlace[] | undefined> = geography;
export const legalPlaces = (city: string) => cities[city] ?? [];

export function legalLead(city: string, place: LegalPlace) {
  const address = [city, place.gu, place.name].filter(Boolean).join(' ');
  const road = place.roads[0];
  const location = road ? road.name + ' ' + road.numbers[0] + ' 등 도로명주소' : '건물의 도로명주소';
  return address + ' 자동문 수리·설치 접수 안내입니다. ' + location + '로 출입구를 확인할 수 있습니다. 이 법정동의 관할 행정동은 ' + place.admins.join('·') + '입니다.';
}
