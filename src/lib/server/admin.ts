import 'server-only';
import { SITE_URL } from '@/lib/site';
import { persistentCloud } from './persistence';
import { redirect } from 'next/navigation';
import { currentUser, type User } from './auth';
export async function requireUser(): Promise<{ user: User }> {
  const user = await currentUser();
  if (!user) redirect('/admin/login/');
  return { user };
}

/** Netlify requests can carry an internal URL. Use the configured public origin for admin form writes. */
export function adminFormOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || (persistentCloud() ? SITE_URL : undefined);
  if (configured) return new URL(configured).origin;
  const url = new URL(request.url);
  const host = request.headers.get('host');
  return host ? new URL(`${url.protocol}//${host}`).origin : url.origin;
}
