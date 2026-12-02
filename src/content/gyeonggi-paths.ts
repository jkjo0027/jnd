import regionData from '../../data/registry/area-aliases.json';

const gyeonggiCities = regionData.baseRegions.filter(region => region.province === 'gyeonggi');

export const gyeonggiCityBySlug = new Map(gyeonggiCities.map(region => [region.label, region]));
const pathsByRegion = new Map(gyeonggiCities.map(region => [region.regionId, `/${region.label}/`]));

export function gyeonggiCityPath(rid: string) {
  return pathsByRegion.get(rid);
}

const neighboringCityPairs = [
  ['가평', '양평'],
  ['구리', '남양주'],
  ['동두천', '양주'],
  ['양주', '의정부'],
  ['양평', '여주'],
  ['여주', '이천'],
  ['연천', '포천'],
] as const;

export function nearbyGyeonggiCities(regionId: string) {
  const city = gyeonggiCities.find(region => region.regionId === regionId)?.label;
  return neighboringCityPairs.flatMap(([first, second]) => {
    const label = city === first ? second : city === second ? first : undefined;
    const neighbor = label && gyeonggiCityBySlug.get(label);
    const path = neighbor ? gyeonggiCityPath(neighbor.regionId) : undefined;
    return label && path ? [{ label, path }] : [];
  });
}

export function legacyGyeonggiRepairPaths() {
  return gyeonggiCities.map(region => ({
    source: `/areas/gyeonggi/${region.regionId}/repair/`,
    destination: `/${region.label}/`,
  }));
}
