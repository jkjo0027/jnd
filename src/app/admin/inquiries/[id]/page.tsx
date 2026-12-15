import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdminShell from '@/components/admin/Shell';
import { requireUser } from '@/lib/server/admin';
import { can } from '@/lib/server/auth';
import { INQUIRY_STATUS_LABEL, inquiryDate, readAll } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export default async function InquiryDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { user } = await requireUser();
  if (!can(user, 'manage')) notFound();
  const [{ id }, { result }, rows] = await Promise.all([params, searchParams, readAll().catch(() => null)]);
  const inquiry = rows?.find((row) => row.id === id);
  if (rows && !inquiry) notFound();

  return (
    <AdminShell user={user} current="/admin/inquiries/" newInquiries={rows?.filter((row) => row.status === 'new').length}>
      <div className="adm-h"><h1>문의 상세</h1><Link className="btn btn-g100" href="/admin/inquiries/">목록으로</Link></div>
      {!inquiry ? <p className="adm-note" role="alert">문의 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        : <>
          <section className="panel">
            <h2>{inquiry.name}</h2>
            <dl style={{ overflowWrap: 'anywhere' }}>
              <dt>접수 번호</dt><dd>{inquiry.id}</dd>
              <dt>연락처</dt><dd>{inquiry.phone}</dd>
              <dt>설치 위치</dt><dd>{inquiry.area || '미입력'}</dd>
              <dt>등록일시</dt><dd>{inquiryDate(inquiry.at)} (한국 시간)</dd>
              {inquiry.sym && <><dt>증상</dt><dd>{inquiry.sym}</dd></>}
              {inquiry.bld && <><dt>건물 유형</dt><dd>{inquiry.bld}</dd></>}
              <dt>문의 내용</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{inquiry.msg || '별도 문의 내용 없음'}</dd>
            </dl>
          </section>
          {result === 'saved' && <p className="adm-ok" role="status">처리 상태를 저장했어요.</p>}
          {result === 'conflict' && <p className="adm-note" role="alert">다른 작업자가 먼저 상태를 변경했어요. 현재 상태를 확인하고 다시 저장해 주세요.</p>}
          {result === 'error' && <p className="adm-note" role="alert">상태를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
          <form className="adm-form" style={{ marginTop: 12 }} method="post" action={`/api/admin/inquiries/${encodeURIComponent(id)}/`}>
            <input type="hidden" name="previous" value={inquiry.status} />
            <label>처리 상태
              <select name="status" defaultValue={inquiry.status}>
                {Object.entries(INQUIRY_STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button className="btn btn-primary" type="submit">상태 저장</button>
          </form>
        </>}
    </AdminShell>
  );
}
