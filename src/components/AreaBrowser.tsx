'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import Icon from '@/components/Icon';

type Place = { name: string; href?: string };
type Group = { name: string; places: Place[] };
export type AreaEntry = {
  name: string;
  province: string;
  tag: string;
  anchor: string;
  href?: string;
  groups: Group[];
};

export default function AreaBrowser({ areas }: { areas: AreaEntry[] }) {
  useEffect(() => {
    const openLinkedArea = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const entry = document.getElementById(id);
      if (entry instanceof HTMLDetailsElement && entry.classList.contains('area-entry')) entry.open = true;
    };
    openLinkedArea();
    window.addEventListener('hashchange', openLinkedArea);
    return () => window.removeEventListener('hashchange', openLinkedArea);
  }, []);

  return <section className="browse" aria-labelledby="area-browser-title">
    <h2 id="area-browser-title">어느 지역인가요?</h2>
    <div className="groups">
      {['경기', '서울', '인천', '충청'].map(province => <div key={province}>
        <p className="p">{province}</p>
        <div className="list">
          {areas.filter(area => area.province === province).map(area => <details key={area.anchor} id={area.anchor} className="area-entry" onToggle={event => {
            if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'start', behavior: 'instant' });
          }}>
            <summary className="row">
              <span className="t">{area.name}</span><span className="tag2">{area.tag}</span><Icon name="chevron-down" className="ch" />
            </summary>
            <div className="area-entry-content">
              {area.href && <Link href={area.href} className="btn btn-outline area-detail-link">{area.name} 출장 안내<Icon name="arrow-right" /></Link>}
              {area.groups.map(group => <div className="area-place-group" key={group.name}>
                <h3>{group.name}</h3>
                <div className="dong-grid">{group.places.map(place => place.href
                  ? <Link prefetch={false} className="dong" key={place.href} href={place.href}>{place.name}</Link>
                  : <span className="dong" key={place.name}>{place.name}</span>)}</div>
              </div>)}
              {!area.href && <div className="area-contact">
                <p>{area.name}의 현장 위치와 증상에 따라 방문 가능 일정과 작업 범위를 안내해 드려요.</p>
                <Link href="/services/repair/">수리 안내</Link> · <Link href="/services/install/">설치 안내</Link> · <Link href="/contact/#inquiry">문의 남기기</Link>
              </div>}
            </div>
          </details>)}
        </div>
      </div>)}
    </div>
  </section>;
}
