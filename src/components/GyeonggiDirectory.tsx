import Link from 'next/link';
import { isPublicPath } from '@/lib/registry';

const districts = [
  ['경기 북부', ['고양', '파주', '양주', '동두천', '연천', '포천', '의정부', '남양주']],
  ['경기 동부', ['가평', '양평', '구리', '하남', '경기광주', '이천', '여주', '성남']],
  ['경기 서부', ['김포', '부천', '광명', '시흥', '안산', '안양', '군포']],
  ['경기 남부', ['과천', '수원', '용인', '오산', '평택', '안성', '화성', '의왕']],
] as const;

export default function GyeonggiDirectory({ current }: { current: string }) {
  return (
    <nav className="gyeonggi-directory" aria-label="경기도 권역별 자동문 출장 안내" data-related-content>
      <h2>경기도 다른 시·군 출장 안내</h2>
      {districts.map(([label, cities]) => (
        <div key={label}>
          <h3>{label}</h3>
          <ul className="related">
            {cities.map(city => {
              const path = `/${city}/`;
              return isPublicPath(path) && <li key={city}>
                {current === path ? <span aria-current="page">{city}</span> : <Link href={path} prefetch={false}>{city}</Link>}
              </li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
