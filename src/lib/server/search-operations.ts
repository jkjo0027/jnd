import 'server-only';
import { randomUUID } from 'node:crypto';
import { persistentCloud, readJSON, updateJSON } from './persistence';

export type SearchReceipt = { provider: string; status: string; http?: number; targets: string[]; at: string; message?: string };
type Phase = 'verify' | 'indexnow' | 'bing' | 'feeds' | 'done';
export type SearchJob = {
  id: string; at: string; phase: Phase; paths: string[]; cursor: number; total: number;
  ready: string[]; blocked: { url: string; errors: string[] }[]; receipts: SearchReceipt[]; errors?: string[];
};
const key = 'search-priority-v1.json';
const empty = () => ({ job: null as SearchJob | null });
export async function searchStatus() {
  return (await readJSON(key, empty)).data.job;
}

export async function queueSearch(paths: string[]) {
  return updateJSON(key, empty, state => {
    if (state.job && state.job.phase !== 'done') return false;
    state.job = { id: randomUUID(), at: new Date().toISOString(), phase: 'verify', paths,
      cursor: 0, total: 0, ready: [], blocked: [], receipts: [] };
    return true;
  });
}


export async function publicationSearchReceipts() {
  const emptyIndex = () => ({ receipts: {} as Record<string, { http: number; at: string }> });
  const emptyFeed = () => ({ receipts: [] as SearchReceipt[] });
  const [priority, index, feeds] = await Promise.all([
    searchStatus().catch(() => null),
    persistentCloud()
      ? readJSON('published-content', emptyIndex, 'jnd-indexnow-v1').then(({ data }) => data).catch(emptyIndex)
      : emptyIndex(),
    readJSON('search-feeds-state-v1.json', emptyFeed).then(({ data }) => data).catch(emptyFeed),
  ]);
  return { priority, index: index.receipts ?? {}, feeds: feeds.receipts ?? [] };
}
