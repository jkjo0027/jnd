import { recordByPath } from './registry';

type DatedCase = { id: string; createdAt: string };

export function newestCaseFirst(a: DatedCase, b: DatedCase) {
  const time = (value: string) => Date.parse(value) || 0;
  const dates = time(b.createdAt) - time(a.createdAt);
  return dates || (a.id === b.id ? 0 : a.id < b.id ? 1 : -1);
}

/** Older site records use their original posting date or their first recorded publication. */
export function registeredCase(href: string, posted?: string): DatedCase {
  const record = recordByPath(href);
  return { id: href.split('/').at(-2) ?? href, createdAt: posted || record?.publishedAt || record?.updatedAt || '' };
}
