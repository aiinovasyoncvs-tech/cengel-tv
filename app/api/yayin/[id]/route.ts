import { NextResponse } from 'next/server';
import { getDb, markSeen } from '@/lib/store';
import { bundleFor } from '@/lib/bundle';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await getDb();
  const screen = db.screens.find((s) => s.id === id);
  if (!screen) return NextResponse.json({ error: 'Ekran bulunamadı' }, { status: 404 });
  markSeen(id).catch(() => {});
  const v = new URL(req.url).searchParams.get('v');
  if (v && Number(v) === db.version) return NextResponse.json({ same: true, version: db.version });
  return NextResponse.json(bundleFor(db, screen));
}
