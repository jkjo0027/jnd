'use client';
import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/Icon';

import { CaseCardRow, RecentCaseCards } from './CaseCards';
import type { CaseEntry } from '@/lib/server/case-directory';

const priority = ['용인', '평택', '화성', '수원'];
const areaAnchor = (area: string) => `case-area-${area.replaceAll(' ', '-')}`;

/** All published records are in the first HTML response. Filters narrow the existing list. */
export default function CaseList({ cases }: { cases: CaseEntry[] }) {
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
      <RecentCaseCards cases={list.slice(0, 3)} />
      {orderedAreas.map(area => {
        const local = list.filter(item => item.area === area);
        if (!local.length) return null;
        const id = areaAnchor(area);
        return <section key={area} id={id} aria-labelledby={`${id}-heading`} style={{ scrollMarginTop: 100 }}>
          <h2 id={`${id}-heading`}>{area} 자동문 시공사례</h2>
          {local[0].areaHref && <p><Link href={local[0].areaHref}>{area} 자동문 수리·설치 출장 안내</Link></p>}
          <div className="case-list-sm">
            {local.map(item => <CaseCardRow key={item.href} item={item} />)}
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
