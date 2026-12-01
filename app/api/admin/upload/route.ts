import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { UPLOAD_DIR, blobEnabled } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Local development upload. On Vercel the browser uploads straight to Blob (/api/admin/blob).
export async function POST(req: Request) {
  if (blobEnabled() || process.env.VERCEL) {
    return NextResponse.json({ error: 'Yayında yükleme Blob üzerinden yapılır.' }, { status: 400 });
  }
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Dosya yok' }, { status: 400 });
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/api/media/${name}`, size: file.size, mime: file.type });
}
