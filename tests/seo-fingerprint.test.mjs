import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
function verify(source) {
  execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', source], { cwd: root });
}

test('content fingerprint detects image, alt and href edits without changing on duplicate entries or order', () => {
  verify(`
    import assert from 'node:assert/strict';
    import { fingerprint } from './scripts/search-fingerprint.ts';
    const photo = { src: '/photos/one.webp', alt: '수리 현장' };
    const other = { src: '/photos/two.webp', alt: '시공 결과' };
    const first = { title: '설치', description: '안내', text: '같은 본문', images: [photo, other], links: ['/guides/g18/', '/cases/c7/'] };
    const baseline = fingerprint(first);
    assert.equal(fingerprint({ ...first, images: [other, photo, photo], links: ['/cases/c7/', '/guides/g18/', '/guides/g18/'] }), baseline);
    assert.notEqual(fingerprint({ ...first, images: [{ ...photo, src: '/photos/new.webp' }, other] }), baseline);
    assert.notEqual(fingerprint({ ...first, images: [{ ...photo, alt: '작업 완료' }, other] }), baseline);
    assert.notEqual(fingerprint({ ...first, links: ['/guides/g18/', '/cases/c6/'] }), baseline);
  `);
});

test('canonical URL encoding normalizes Korean spelling and preserves percent-escaped separators', () => {
  verify(`
    import assert from 'node:assert/strict';
    import { encodePathname, normalizePathname } from './src/lib/url-path.ts';
    assert.equal(encodePathname('/용인/'.normalize('NFD')), '/%EC%9A%A9%EC%9D%B8/');
    assert.equal(encodePathname('/%ec%9a%a9%ec%9d%b8/'), '/%EC%9A%A9%EC%9D%B8/');
    assert.equal(normalizePathname('/%EC%9A%A9%EC%9D%B8/'), '/용인/');
    assert.equal(normalizePathname('/a%2fb/'), '/a%2Fb/');
    assert.equal(encodePathname('/a%2fb/'), '/a%2Fb/');
    assert.equal(encodePathname('/a%252fb/'), '/a%252fb/');
  `);
});
