import regionData from '../../data/registry/area-aliases.json';

const gyeonggiCities = regionData.baseRegions.filter(region => region.province === 'gyeonggi');

export const gyeonggiCityBySlug = new Map(gyeonggiCities.map(region => [region.label, region]));
const pathsByRegion = new Map(gyeonggiCities.map(region => [region.regionId, `/${region.label}/`]));

export function gyeonggiCityPath(rid: string) {
  return pathsByRegion.get(rid);
}

export function legacyGyeonggiRepairPaths() {
  return gyeonggiCities.map(region => ({
    source: `/areas/gyeonggi/${region.regionId}/repair/`,
    destination: `/${region.label}/`,
  }));
}
