import { CITIES } from '@/content/site-data';
import { cityLink, guLink, placeLink } from './links';

export type CoverageArea = {
  city: (typeof CITIES)[number]; group?: string; place?: string;
  name: string; path: string; cityPath: string; groupPath?: string;
};

/** These named service areas are already part of the customer's approved travel directory. */
export const coverageAreas: CoverageArea[] = CITIES.flatMap(city => {
  const cityPath = cityLink(city).href;
  const result: CoverageArea[] = [{ city, name: city.c, path: cityPath, cityPath }];
  for (const group of city.gus) {
    const groupPath = guLink(city, group.g).href;
    if (group.g !== '전체') result.push({ city, group: group.g, name: group.g, path: groupPath, cityPath });
    for (const place of group.d) {
      result.push({ city, group: group.g, place, name: place, path: placeLink(city, group.g, place).href,
        cityPath, groupPath });
    }
  }
  return result.filter(area => area.path.startsWith('/areas/coverage/'));
});

const byPath = new Map(coverageAreas.map(area => [area.path, area]));
export const coverageAreaByPath = (path: string) => byPath.get(path);
