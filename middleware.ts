import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, isValidSession } from './lib/auth';

export async function middleware(req: NextRequest) {
  const ok = await isValidSession(req.cookies.get(COOKIE)?.value);
  if (ok) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Oturum gerekli' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/giris';
  url.searchParams.set('sonra', req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/panel/:path*', '/api/admin/:path*'] };
