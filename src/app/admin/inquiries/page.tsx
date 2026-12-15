import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdminShell from '@/components/admin/Shell';
import { requireUser } from '@/lib/server/admin';
import { can } from '@/lib/server/auth';
import { INQUIRY_STATUS_LABEL, inquiryDate, readAll } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export default async function Inquiries() {
  const { user } = await requireUser();
  if (!can(user, 'manage')) notFound();
  const rows = await readAll().catch(() => null);
  const newest = rows?.slice().sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  return (
    <AdminShell user={user} current="/admin/inquiries/" newInquiries={rows?.filter((row) => row.status === 'new').length}>
      <div className="adm-h"><h1>문의 관리</h1></div>
      {newest === undefined ? <p className="adm-note" role="alert">문의 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        : newest.length === 0 ? <div className="panel">접수된 문의가 없어요.</div>
        : <div className="adm-list">{newest.map((row) => (
          <Link className="adm-item" key={row.id} href={`/admin/inquiries/${encodeURIComponent(row.id)}/`}>
            <span className="m" style={{ overflowWrap: 'anywhere' }}>
              <b>{row.name} · {row.phone}</b>
              <span>{row.area || '설치 위치 미입력'} · {inquiryDate(row.at)}</span>
              <span>{row.msg ? row.msg.slice(0, 110) + (row.msg.length > 110 ? '…' : '') : '별도 문의 내용 없음'}</span>
            </span>
            <span className={`badge ${row.status === 'checked' ? 'approved' : row.status}`}>{INQUIRY_STATUS_LABEL[row.status]}</span>
          </Link>
        ))}</div>}
    </AdminShell>
  );
}
