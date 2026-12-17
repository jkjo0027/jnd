import Link from 'next/link';
import { priorityDirectory, priorityFeatured, priorityRegions } from '@/lib/priority-regions';
import RegionPhotoCard from './RegionPhotoCard';

export default function PriorityAreas({ compact = false, hub }: { compact?: boolean; hub?: string }) {
  const regions = hub ? priorityRegions.filter(region => region.hub === hub) : priorityRegions;
  if (!regions.length) return null;
  return <section className={compact ? "priority-areas priority-areas--compact" : "priority-areas"} aria-label="경기 남부 주요 출장 지역">
    {!hub && <h2>평택·동탄·수원·용인 자동문 출장</h2>}
    {regions.map(region => <div key={region.name}>
      {hub
        ? <h2>{region.name}에서 자주 찾는 출장 지역</h2>
        : <h3><Link prefetch={false} href={region.hub}>{region.name} 자동문 수리·설치</Link></h3>}
      {compact
        ? <ul>{priorityFeatured(region).map(place => <li key={place.path}><Link prefetch={false} href={place.path}>{place.label}</Link></li>)}</ul>
        : <div className="region-photos">{priorityFeatured(region).map(place => <RegionPhotoCard
            key={place.path} path={place.path} title={`${region.name} ${place.label} 자동문 수리`} priority />)}</div>}
      {hub && <details><summary>{region.name} 전체 읍·면·동 안내</summary>
        <ul>{priorityDirectory(region).map(place => <li key={place.path}><Link prefetch={false} href={place.path}>{place.label} 자동문 수리·설치</Link></li>)}</ul>
      </details>}
    </div>)}
  </section>;
}
