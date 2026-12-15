import { availableParallelism } from 'node:os';
import type { NextConfig } from 'next';
import type { LedgerRecord } from './src/lib/registry';
import ledger from './data/registry/publication-ledger.json';
import handbookGroups from './src/content/handbook-groups.json';
import { legacyGyeonggiRepairPaths } from './src/content/gyeonggi-paths';

/** 품질 감사에서 통합(C/HOLD) 판정된 지역 센서·모터 URL → 지역 수리 페이지로 영구 리디렉션. D(사실 미확인) 페이지는 리디렉션 없이 404 */
const records: LedgerRecord[] = ledger.records as LedgerRecord[];
const mergeRedirects = records
  .filter((r) => r.contentStatus === 'HOLD' && r.qualityClass === 'C' && r.mergeTarget)
  .map((r) => ({
    source: r.path,
    destination: encodeURI(r.mergeTarget!) + (r.type === 'handbook' && handbookGroups.some(g => g.topics.includes(r.path.split('/')[2]))
      ? `#${r.path.split('/')[2]}` : r.type === 'region-service' && r.path.endsWith('/install/') ? '#install' : ''),
    permanent: true,
  }));

// Region IDs are unique across provinces. Old URLs using the other province
// used to serve the same HTML as the published region.
const provinceRedirects = records
  .filter(r => r.path.startsWith('/areas/') && r.type === 'region-service' && ((r.contentStatus === 'PUBLISHED' && r.indexEligibility) || (r.status === 'merged' && r.path.endsWith('/install/'))))
  .map(r => ({
    source: r.path.replace(/^\/areas\/(seoul|gyeonggi)\//, (_, province) =>
      province === 'seoul' ? '/areas/gyeonggi/' : '/areas/seoul/'),
    destination: r.status === 'merged' && r.mergeTarget ? `${encodeURI(r.mergeTarget)}#install` : r.path,
    permanent: true,
  }));

// Reuse anonymous HTML for deployment-owned details. CMS-only pages keep their live responses.
const publicDetailPaths = records
  .filter(r => r.contentStatus === 'PUBLISHED' && r.indexEligibility &&
    (r.type === 'local-area' || r.type === 'region-service' ||
      /^(?:\/guides\/g\d+|\/cases\/c\d+|\/services\/[^/]+)\/$/.test(r.path)))
  .map(r => r.path);
const requestVariants = ['authorization', 'rsc', 'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch'];
const privateCookies = ['jnd_admin', '__prerender_bypass'];

// 운영 호스트는 https://jndsystem.kr 하나로 고정한다. (src/lib/site.ts)
const nextConfig: NextConfig = {
  experimental: { cpus: Math.min(4, availableParallelism()) },
  outputFileTracingIncludes: {
    '/case-search-image/*': ['./node_modules/pretendard/dist/public/static/alternative/Pretendard-Black.ttf'],
  },
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  images: { unoptimized: true },
  async rewrites() {
    return [{
      source: '/:key([A-Za-z0-9-]{8,128}).txt',
      destination: '/indexnow/:key.txt',
    }];
  },
  async redirects() {
    return [
      {
        source: '/:path(.*)',
        has: [{ type: 'host', value: 'jndsystem-kr.netlify.app' }],
        destination: 'https://jndsystem.kr/:path',
        statusCode: 301,
      },
      {
        source: encodeURI('/화성/오산동/'),
        destination: encodeURI('/화성/여울동/'),
        permanent: true,
      },
      ...mergeRedirects,
      ...provinceRedirects,
      {
        // Yangji was promoted from myeon to eup in January 2026.
        source: encodeURI('/용인/양지면/'),
        destination: encodeURI('/용인/양지읍/'),
        permanent: true,
      },
      ...legacyGyeonggiRepairPaths().flatMap(({ source, destination }) => [source, source.replace('/gyeonggi/', '/seoul/')].map(path => ({
        source: path,
        destination: encodeURI(destination),
        permanent: true,
      }))),
    ];
  },
  async headers() {
    return [
      {
        source: '/jnd-indexnow-deploy.txt',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex' },
        ],
      },
      ...publicDetailPaths.map(source => ({
        source,
        missing: [
          ...requestVariants.map(key => ({ type: 'header' as const, key })),
          ...privateCookies.map(key => ({ type: 'cookie' as const, key })),
        ],
        headers: [
          { key: 'Netlify-CDN-Cache-Control', value: 'public, durable, s-maxage=300' },
          { key: 'Netlify-Vary', value: `query, header=${requestVariants.join('|')}, cookie=${privateCookies.join('|')}` },
        ],
      })),
      {
        // 관리자·미리보기·API 는 색인 금지 (robots.txt 차단은 noindex 대용이 아니다)
        source: '/(admin|api|preview)(.*)',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default nextConfig;
