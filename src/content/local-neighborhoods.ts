import neighborhoodData from './local-neighborhoods.json';
import { branchCasePath, publicBranchCases } from './branch-cases';

type Neighborhood = (typeof neighborhoodData.r48)[number];

export function neighborhoodsFor(rid: string): Neighborhood[] {
  return neighborhoodData[rid as keyof typeof neighborhoodData] ?? [];
}

export const neighborhoodPath = (cityPath: string, name: string) => `${cityPath}${name}/`;

export function neighborhoodCases(ids: string[]) {
  return ids.flatMap(id => {
    const branch = publicBranchCases.find(c => c.slug === id);
    return branch ? [{ href: branchCasePath(id), title: branch.title, work: branch.work }] : [];
  });
}
