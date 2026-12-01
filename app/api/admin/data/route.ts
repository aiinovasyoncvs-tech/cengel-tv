import { NextResponse } from 'next/server';
import { getDb, saveDb, getSeen, storageMode, blobEnabled } from '@/lib/store';
import type { Db } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [db, seen] = await Promise.all([getDb(), getSeen()]);
  return NextResponse.json({ db, seen, storage: storageMode(), blob: blobEnabled(), now: Date.now() });
}

export async function PUT(req: Request) {
  const body = (await req.json()) as Db;
  if (!body || !body.settings || !Array.isArray(body.playlists)) {
    return NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 });
  }
  const saved = await saveDb(body);
  return NextResponse.json({ version: saved.version, updatedAt: saved.updatedAt });
}
