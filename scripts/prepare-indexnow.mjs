import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { FINGERPRINT_VERSION } from './search-fingerprint.ts';

const snapshotFile = 'netlify/lib/indexnow-build.json';
const markerFile = 'public/jnd-indexnow-deploy.txt';
const reportFile = 'var/indexnow-build-audit.json';
const deployId = process.env.DEPLOY_ID ?? '';
let pages = null;
let priority = [];

function launch(args) {
  const child = spawn(process.execPath, args, {
    env: { ...process.env, CONTACT_MODE: process.env.CONTACT_MODE || 'live' },
    stdio: 'inherit',
    windowsHide: true,
  });
  return {
    child,
    done: once(child, 'exit').then(([code]) => code === 0).catch(error => {
      console.error('[indexnow] Could not start build verification:', error.message);
      return false;
    }),
  };
}

if (process.env.CONTEXT === 'production' && /^[a-f\d]{24}$/u.test(deployId)) {
  try {
    const listener = createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const { port } = listener.address();
    const closed = once(listener, 'close');
    listener.close();
    await closed;
    const base = `http://127.0.0.1:${port}`;
    const server = launch(['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)]);
    try {
      let ready = false;
      for (let attempt = 0; attempt < 40 && server.child.exitCode === null; attempt++) {
        try {
          const response = await fetch(base + '/sitemap.xml', { signal: AbortSignal.timeout(1000) });
          await response.body?.cancel();
          if (response.ok) { ready = true; break; }
        } catch { /* The compiled site may still be starting. */ }
        await sleep(250);
      }
      if (!ready) throw new Error('The compiled site did not start.');
      await mkdir('var', { recursive: true });
      const audit = launch(['scripts/audit-seo-geo.ts', '--base', base, '--yeti', '--require-graph', '--out', reportFile]);
      if (!await audit.done) throw new Error('The compiled site did not pass the canonical URL audit.');
      const report = JSON.parse(await readFile(reportFile, 'utf8'));
      if (report.summary.errors !== 0 || report.fingerprintVersion !== FINGERPRINT_VERSION || !report.pages.length) {
        throw new Error('The compiled site audit is incomplete.');
      }
      const checked = Object.fromEntries(report.pages.map(page => [page.canonical, page.hash]));
      const prioritySitemap = await fetch(base + '/sitemap-priority-regions.xml', { signal: AbortSignal.timeout(5000) });
      if (!prioritySitemap.ok) throw new Error('Could not read the priority region sitemap.');
      const xml = await prioritySitemap.text();
      priority = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(match => match[1])
        .filter(url => Object.hasOwn(checked, url));
      if (!priority.length) throw new Error('No audited priority URLs were found.');
      pages = checked;
    } finally {
      server.child.kill();
      await server.done;
    }
  } catch (error) {
    console.error('[indexnow] Notifications disabled for this deploy:', error.message);
  }
}

await writeFile(snapshotFile, JSON.stringify({ deployId, fingerprintVersion: FINGERPRINT_VERSION, pages, priority }) + '\n');
await writeFile(markerFile, (pages ? deployId : 'inactive') + '\n');
console.log('[indexnow] Compiled canonical URL snapshot:', pages ? Object.keys(pages).length : 'inactive');
