import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import RegionPageView from '@/components/RegionPage';
import { pageMeta } from '@/lib/seo';
import { allRegionPages, regionPageByPath } from '@/content/gen/compose';
import { isPublicPath } from '@/lib/registry';
import AuthoredPageView from '@/components/AuthoredPage';
import { liveByPath } from '@/lib/server/content';
export const dynamicParams = true;
export function generateStaticParams() {
    return allRegionPages().filter((g) => g.path.startsWith('/areas/') && isPublicPath(g.path)).map((g) => ({ province: g.province, rid: g.rid, service: g.service }));
}
export async function generateMetadata({ params }: {
    params: Promise<{
        province: string;
        rid: string;
        service: string;
    }>;
}): Promise<Metadata> {
    const { province, rid, service } = await params;
    const g = regionPageByPath(`/areas/${province}/${rid}/${service}/`);
    if (g)
        return isPublicPath(g.path) ? pageMeta({ title: g.path === '/areas/seoul/r21/motor/'
            ? '용산 자동문 모터 교체 | 구동부 진단과 출장 상담' : g.title, description: g.description,
            descriptionContext: [g.lead, g.region.access, ...g.sections.flatMap(s => s.paras ?? [])], path: g.path }) : {};
    const a = (await liveByPath(`/areas/${province}/${rid}/${service}/`));
    return a ? pageMeta({ title: a.seoTitle || a.title, description: a.seoDesc || a.summary, path: a.path, authored: true, explicitDescription: !!a.seoDesc }) : {};
}
export default async function RegionRoute({ params }: {
    params: Promise<{
        province: string;
        rid: string;
        service: string;
    }>;
}) {
    const { province, rid, service } = await params;
    const g = regionPageByPath(`/areas/${province}/${rid}/${service}/`);
    if (!g) {
        const a = (await liveByPath(`/areas/${province}/${rid}/${service}/`));
        if (a)
            return <AuthoredPageView p={a}/>;
        notFound();
    }
    if (!isPublicPath(g.path))
        notFound();
    return <RegionPageView g={g}/>;
}

export const dynamic = 'force-dynamic';
