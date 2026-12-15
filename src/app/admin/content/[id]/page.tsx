import { notFound } from 'next/navigation';
import AdminShell from '@/components/admin/Shell';
import Editor from '@/components/admin/Editor';
import { requireUser } from '@/lib/server/admin';
import { can } from '@/lib/server/auth';
import { getPage, validatePage, listSnapshots, hubOptions, regionOptions, verifiedServices } from '@/lib/server/content';
import { priorityLocationOptions } from '@/lib/priority-regions';
import { MAX_MB, ALLOWED } from '@/lib/server/uploads';
export const dynamic = 'force-dynamic';
export default async function EditPage({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { user } = await requireUser();
    const p = (await getPage((await params).id));
    if (!p)
        notFound();
    return (<AdminShell user={user} current="/admin/content/">
      {can(user, 'manage') && ['published', 'error'].includes(p.status) && <form action="/api/admin/search/" method="post" className="adm-note">
        <input type="hidden" name="path" value={p.path} />
        <button className="btn btn-g100">이 페이지의 검색 제출 요청</button>
      </form>}
      <Editor initial={p} validation={(await validatePage(p))} snapshots={(await listSnapshots(p.id))} canEdit={can(user, 'edit-drafts')} canPublish={can(user, 'manage')} options={{ hubs: hubOptions(), regions: regionOptions(), services: verifiedServices(), caseLocations: priorityLocationOptions(), upload: { maxMb: MAX_MB, allowed: ALLOWED } }}/>
    </AdminShell>);
}
