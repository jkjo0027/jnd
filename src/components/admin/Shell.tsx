import Link from 'next/link';
import Icon from '@/components/Icon';
import { BRAND } from '@/lib/site';
import { can, type User } from '@/lib/server/auth';

const NAV = [
  ['/admin/', '대시보드', 'layout-dashboard'], ['/admin/new/', '새 페이지 작성', 'square-pen'], ['/admin/content/', '작성한 페이지', 'file-text'], ['/admin/pages/', '페이지 대장', 'map-pin'], ['/admin/cases/', '시공사례', 'images'],
] as const;
export default function AdminShell({ user, current, children, newInquiries }: {
  user: User; current: string; children: React.ReactNode; newInquiries?: number;
}) {
  const inquiryPath = '/admin/inquiries/';
  const items = can(user, 'manage') ? [...NAV, [inquiryPath, '문의 관리', 'inbox'] as const, ['/admin/search/', '검색 제출', 'globe'] as const] : NAV;
  const nav = (cls: string) => items.map(([h, t, i]) => (
    <Link key={h} href={h} className={`${cls}${current === h ? ' on' : ''}`}>
      <Icon name={i} /><span className="t">{t}</span>
      {h === inquiryPath && newInquiries !== undefined && newInquiries > 0 &&
        <span className="badge" aria-label={`미확인 문의 ${newInquiries}건`}>{newInquiries}</span>}
    </Link>
  ));
  return (
    <div className="adm">
      <aside className="adm-side">
        <p className="brand">{BRAND} <small>관리자</small></p>
        {nav('adm-nav')}
        <span style={{ flex: 1 }} />
        <p style={{ margin: '0 12px 8px', fontSize: 'var(--fs-c)', color: 'var(--g500)' }}>{user.id} · {user.role}</p>
        <form action="/api/admin/logout" method="post"><button type="submit" className="adm-nav" style={{ width: '100%', color: 'var(--g600)' }}><Icon name="log-out" />로그아웃</button></form>
      </aside>
      <div className="adm-main">
        <div className="adm-topbar">{nav('adm-nav')}</div>
        <div className="adm-body">{children}</div>
      </div>
    </div>
  );
}
