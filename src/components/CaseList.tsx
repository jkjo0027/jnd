'use client';
import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/Icon';

export type CaseListEntry = {
  href: string;
  title: string;
  summary: string;
  result?: string;
  kind: 'repair' | 'install';
  topic?: string;
  area: string;
  areaHref?: string;
  photo?: string;
};

const workNames = { repair: '수리', install: '설치·교체' } as const;
const priority = ['용인', '평택', '화성', '수원'];
const areaAnchor = (area: string) => `case-area-${area.replaceAll(' ', '-')}`;

/** All published records are in the first HTML response. Filters narrow the existing list. */
export default function CaseList({ cases }: { cases: CaseListEntry[] }) {
  const [region, setRegion] = useState('');
  const [work, setWork] = useState('');
  const areas = [...new Set(cases.map(item => item.area))];
  const orderedAreas = [...priority.filter(area => areas.includes(area)), ...areas.filter(area => !priority.includes(area)).sort((a, b) => a.localeCompare(b, 'ko'))];
  const topics = [...new Set(cases.flatMap(item => item.topic ? [item.topic] : []))].sort((a, b) => a.localeCompare(b, 'ko'));
  const list = cases.filter(item => (!region || item.area === region) && (!work || work === item.kind || work === `topic:${item.topic}`));
  return (
    <>
      <div className="filters">
        <div className="row">
          <label htmlFor="case-region" className="k">지역</label>
          <select id="case-region" className="f" value={region} onChange={e => setRegion(e.target.value)}>
            <option value="">전체 지역</option>
            {orderedAreas.map(area => <option key={area}>{area}</option>)}
          </select>
        </div>
        <div className="row">
          <label htmlFor="case-work" className="k">작업</label>
          <select id="case-work" className="f" value={work} onChange={e => setWork(e.target.value)}>
            <option value="">전체 작업</option>
            <option value="repair">수리</option>
            <option value="install">설치·교체</option>
            {topics.length > 0 && <optgroup label="부품·작업 주제">
              {topics.map(topic => <option key={topic} value={`topic:${topic}`}>{topic}</option>)}
            </optgroup>}
          </select>
        </div>
      </div>
      <p aria-live="polite">공개 작업 기록 {list.length}건</p>
      {!region && !work && list.length > 0 && <nav className="related" aria-label="지역별 시공사례 바로가기">
        {orderedAreas.map(area => <a key={area} href={`#${areaAnchor(area)}`}>{area}</a>)}
      </nav>}
      {orderedAreas.map(area => {
        const local = list.filter(item => item.area === area);
        if (!local.length) return null;
        const id = areaAnchor(area);
        return <section key={area} id={id} aria-labelledby={`${id}-heading`} style={{ scrollMarginTop: 100 }}>
          <h2 id={`${id}-heading`}>{area} 자동문 시공사례</h2>
          {local[0].areaHref && <p><Link href={local[0].areaHref}>{area} 자동문 수리·설치 출장 안내</Link></p>}
          <div className="case-list-sm">
            {local.map(item => <Link key={item.href} href={item.href} className="case-sm">
              {item.photo && <span className="th"><img src={item.photo} alt={item.title} loading="lazy" width={800} height={600} className="img-cover" /></span>}
              <span className="tx">
                <span className="k" style={{ display: 'block' }}>{workNames[item.kind]}</span>
                <strong className="t">{item.title}</strong>
                <span style={{ display: 'block', marginTop: 4 }}>{item.summary}</span>
                {item.result && <span style={{ display: 'block', marginTop: 4 }}>결과 · {item.result}</span>}
              </span>
              <Icon name="chevron-right" className="ch" />
            </Link>)}
          </div>
        </section>;
      })}
      {list.length === 0 && <div className="cases-empty" role="status">
        <Icon name="search-x" />
        <p className="t">선택한 지역과 작업에 해당하는 공개 사례가 없어요</p>
        <button type="button" className="btn btn-ink" onClick={() => { setRegion(''); setWork(''); }}>전체 사례 보기</button>
      </div>}
    </>
  );
}
