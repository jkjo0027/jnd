import { NextResponse, type NextRequest } from 'next/server';
import { adminFormOrigin } from '@/lib/server/admin';
import { can, currentUser } from '@/lib/server/auth';
import { StorageConflict } from '@/lib/server/persistence';
import { isInquiryStatus, setInquiryStatus } from '@/lib/server/store';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!can(user, 'manage')) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const origin = adminFormOrigin(req);
  if (req.headers.get('origin') !== origin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const status = form?.get('status');
  const previous = form?.get('previous');
  if (!isInquiryStatus(status) || !isInquiryStatus(previous)) {
    return NextResponse.json({ error: 'invalid status' }, { status: 400 });
  }

  const { id } = await params;
  const target = new URL(`/admin/inquiries/${encodeURIComponent(id)}/`, origin);
  try {
    const result = await setInquiryStatus(id, status, previous);
    if (result === 'missing') return NextResponse.json({ error: 'not found' }, { status: 404 });
    target.searchParams.set('result', result);
  } catch (error) {
    target.searchParams.set('result', error instanceof StorageConflict ? 'conflict' : 'error');
  }
  return NextResponse.redirect(target, 303);
}
