import records from './branch-cases.json';
import { isPublicPath } from '@/lib/registry';

export const branchCasePath = (slug: string) => `/cases/${slug}/`;
export const publicBranchCases = records.filter(record => isPublicPath(branchCasePath(record.slug)));
export type BranchCase = typeof publicBranchCases[number];

export const casePartGroups: Record<string, string> = { control: 'controller', power: 'backup', door: 'operator' };

export function casesForPartGroup(category: string) {
  return publicBranchCases.filter(record => (casePartGroups[record.category] ?? record.category) === category);
}
