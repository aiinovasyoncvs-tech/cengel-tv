import { NextResponse } from 'next/server';
import { COOKIE, adminPassword, sessionToken } from '@/lib/auth';

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({ password: '' }));
  const expected = adminPassword();
  if (!expected) return NextResponse.json({ error: 'Sunucuda ADMIN_PASSWORD tanımlı değil.' }, { status: 500 });
  if (password !== expected) return NextResponse.json({ error: 'Şifre yanlış.' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await sessionToken(), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 60,
  });
  return res;
}
