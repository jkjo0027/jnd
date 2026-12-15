import { NextResponse, type NextRequest } from 'next/server';
import { adminFormOrigin } from '@/lib/server/admin';
import { currentUser, can } from '@/lib/server/auth';
import { liveByPath } from '@/lib/server/content';
import { priorityCaseLocation } from '@/lib/priority-regions';
import { queueSearch } from '@/lib/server/search-operations';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const user = await currentUser();
  const origin = adminFormOrigin(req);
  if (!can(user, 'manage') || req.headers.get('origin') !== origin) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'invalid request' }, { status: 400 });
  const path = form.get('path');
  const paths: string[] = [];
  if (path) {
    if (typeof path !== 'string') return NextResponse.json({ error: 'invalid path' }, { status: 400 });
    const page = await liveByPath(path);
    if (!page) return NextResponse.json({ error: 'not found' }, { status: 404 });
    const place = page.type === 'case' ? priorityCaseLocation(page) : null;
    paths.push(page.path, page.hub, '/');
    if (place) paths.push(place.region.hub, ...(place.path ? [place.path] : []));
  }
  const target = new URL('/admin/search/', origin);
  target.searchParams.set('result', await queueSearch([...new Set(paths.filter(Boolean))]) ? 'queued' : 'busy');
  return NextResponse.redirect(target, 303);
}
