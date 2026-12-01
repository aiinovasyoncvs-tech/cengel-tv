import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { del } from '@vercel/blob';
import { UPLOAD_DIR, blobEnabled } from '@/lib/store';

export async function POST(req: Request) {
  const { url } = await req.json();
  try {
    if (typeof url === 'string' && url.startsWith('/api/media/')) {
      const name = path.basename(url);
      await fs.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
    } else if (typeof url === 'string' && blobEnabled() && url.includes('blob.vercel-storage.com')) {
      await del(url);
    }
  } catch {}
  return NextResponse.json({ ok: true });
}
