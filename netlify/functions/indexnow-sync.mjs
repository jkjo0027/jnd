import { getStore } from '@netlify/blobs';
import proof from '../../data/ops/indexnow.json' with { type: 'json' };
import snapshot from '../lib/indexnow-build.json' with { type: 'json' };
import { includePublishedPages, syncIndexNow } from '../lib/indexnow-sync.mjs';

export default async function indexNow() {
  if (!snapshot.pages) return;
  const store = getStore({ name: 'jnd-indexnow-v1', consistency: 'strong' });
  const content = await getStore({ name: 'jnd-cms-v1', consistency: 'strong' }).get('content-v1.json', { type: 'json' });
  const published = content?.published ?? {};
  const result = await syncIndexNow({
    snapshot: includePublishedPages(snapshot, published), store,
    key: process.env.INDEXNOW_KEY || proof.key, publicKey: proof.key,
  });
  console.log('[indexnow]', JSON.stringify({ deploy: snapshot.deployId, ...result }));
}

export const config = { schedule: '*/15 * * * *' };
