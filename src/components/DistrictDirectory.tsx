'use client';

import { useState } from 'react';
import Link from 'next/link';

type DirectoryEntry = { name: string; gu: string; legal: string[]; roads: string[] };
const compact = (s: string) => s.normalize('NFC').replace(/\s+/gu,'');

export default function DistrictDirectory({path, places}: {path: string; places: DirectoryEntry[]}) {
  const [query,setQuery] = useState('');
  const key = compact(query);
  const matches = places.filter(p => [p.gu + p.name, ...p.legal, ...p.roads].some(value => compact(value).includes(key)));
  return <section><h3>주소로 읍·면·동 찾기</h3>
    <label>행정동·법정동·리 또는 도로명 <input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
    <p aria-live="polite">{key ? `일치하는 읍·면·동 ${matches.length}곳` : `전체 읍·면·동 ${places.length}곳`}</p>
    {key && !matches.length && <p>도로는 상가 자료에서 확인한 주요 도로만 검색됩니다. 건물번호를 빼거나 법정동·리 이름으로 찾아보세요.</p>}
    {[...new Set(matches.map(d => d.gu))].map(gu => <div key={gu}>
      {gu && <h4>{gu}</h4>}
      <ul className="b" style={{columns: '11em'}}>{matches.filter(d => d.gu === gu).map(d => <li key={d.name}>
        <Link prefetch={false} href={path + d.name + '/'}>{d.name}</Link>{d.legal.length > 0 && d.legal[0] !== d.name && <small> · {d.legal.slice(0,2).join('·')}</small>}
      </li>)}</ul>
    </div>)}
  </section>;
}
