import Link from 'next/link';
import Icon from '@/components/Icon';
import type { CaseEntry } from '@/lib/server/case-directory';

const workNames = { repair: '수리', install: '설치·교체' } as const;

export function CaseCardRow({ item }: { item: CaseEntry }) {
  return <Link href={item.href} className="case-sm">
    {item.photo && <span className="th"><img src={item.photo} alt={item.photoAlt || item.title} loading="lazy" width={800} height={600} className="img-cover" /></span>}
    <span className="tx">
      <span className="k" style={{ display: 'block' }}>{workNames[item.kind]}</span>
      <strong className="t">{item.title}</strong>
      <span style={{ display: 'block', marginTop: 4 }}>{item.summary}</span>
      {item.result && <span style={{ display: 'block', marginTop: 4 }}>결과 · {item.result}</span>}
    </span>
    <Icon name="chevron-right" className="ch" />
  </Link>;
}

export function RecentCaseCards({ cases }: { cases: CaseEntry[] }) {
  if (!cases.length) return null;
  const heading = '최근 등록한 사례';
  return <section className="au-list" aria-label={heading}>
    <h2 style={{ margin: '40px 0 12px', fontSize: 'var(--fs-3)', fontWeight: 800 }}>{heading}</h2>
    <div className="guides-list">
      {cases.map(item => <Link key={item.href} href={item.href} className="guide-card">
        {item.photo && <img src={item.photo} alt={item.photoAlt || item.title} loading="lazy" width={480} height={270} className="recent-case-photo" />}
        <p className="t">{item.title}</p><p className="d">{item.summary}</p>
        <span className="more">시공사례 보기<Icon name="arrow-right" size={14} /></span>
      </Link>)}
    </div>
  </section>;
}
