import { BRAND } from './site';

const caseTitles: Record<string, string> = {
  '/cases/c4/': '동탄 편개형 자동문·카드리더기 설치',
  '/cases/c5/': '성남 사무실 이중슬라이딩 자동문 설치',
  '/cases/c6/': '안양 상가 여닫이 유리문을 자동문으로 교체',
  '/cases/c7/': '경기광주 주택상가 자동문 신규 설치',
  '/cases/c8/': '화성 교회 강화도어를 편개형 자동문으로 교체',
};

/** 긴 제목의 부연·지역 나열만 덜어낸다. 본문 제목과 확인된 현장 정보는 보존한다. */
export function searchTitle(original: string, path: string): string {
  if (original.length >= 25 && original.length <= 42) return original;
  const [heading] = original.split(/\s*\|\s*/u);
  const topic = caseTitles[path] ?? heading.split(/\s*—\s*/u)[0].trim();
  const branded = `${topic} | ${BRAND}`;
  if (branded.length >= 25 && branded.length <= 42) return branded;
  if (original.length > 42) return heading.length <= 42 && heading.length >= 25 ? heading : original;
  const qualifier = path.startsWith('/cases/') ? '현장 사례' : path.startsWith('/equipment/parts/') ? '교체 전 확인' : '';
  return qualifier ? `${topic} · ${qualifier} | ${BRAND}` : original;
}
