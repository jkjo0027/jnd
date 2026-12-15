import { notFound } from 'next/navigation';
import AdminShell from '@/components/admin/Shell';
import { requireUser } from '@/lib/server/admin';
import { can } from '@/lib/server/auth';
import { searchStatus } from '@/lib/server/search-operations';

export const dynamic = 'force-dynamic';

export default async function SearchOperations({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const { user } = await requireUser();
  if (!can(user, 'manage')) notFound();
  const [job, { result }] = await Promise.all([searchStatus(), searchParams]);
  return <AdminShell user={user} current="/admin/search/">
    <div className="adm-h"><h1>검색 제출</h1></div>
    {result === 'queued' && <p className="adm-ok">제출 요청을 접수했어요. 운영 사이트의 확인을 마친 주소부터 처리합니다.</p>}
    {result === 'busy' && <p className="adm-note">이미 처리 중인 제출 요청이 있어요.</p>}
    <section className="panel">
      <h2>동탄·용인·수원·평택 우선 제출</h2>
      <p>네이버·빙 공유 IndexNow, Google 사이트맵과 WebSub, 키가 연결된 Bing Webmaster를 순서대로 처리합니다.</p>
      <form action="/api/admin/search/" method="post">
        <button className="btn btn-primary" disabled={!!job && job.phase !== 'done'}>지역 페이지 일괄 제출 요청</button>
      </form>
    </section>
    {job && <section className="panel">
      <h2>{job.phase === 'done' ? '최근 처리 결과' : '처리 중'}</h2>
      <p>검증 통과 {job.ready.length}건 · 보류 {job.blocked.length}건{job.total ? ` · 검사 ${job.cursor}/${job.total}` : ''}</p>
      {job.errors?.map(error => <p key={error} role="alert">{error}</p>)}
      <ul>{job.receipts.map((receipt, index) => <li key={`${receipt.provider}-${index}`}>
        {receipt.provider} · {receipt.status === 'accepted' ? '요청 접수' : receipt.status === 'skipped' ? '보류' : '실패'}
        {receipt.http ? ` · HTTP ${receipt.http}` : ''}{receipt.message ? ` · ${receipt.message}` : ''}
      </li>)}</ul>
      {job.blocked.length > 0 && <details><summary>검증을 통과하지 못한 주소</summary><ul>
        {job.blocked.map(row => <li key={row.url}>{row.url} · {row.errors.join(', ')}</li>)}
      </ul></details>}
    </section>}
  </AdminShell>;
}
