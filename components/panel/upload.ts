'use client';
import { upload } from '@vercel/blob/client';

export async function uploadFile(file: File, useBlob: boolean): Promise<{ url: string; size: number; mime: string }> {
  if (useBlob) {
    const safe = file.name.normalize('NFKD').replace(/[^\w.\-]+/g, '-');
    const b = await upload(`medya/${safe}`, file, { access: 'public', handleUploadUrl: '/api/admin/blob', contentType: file.type });
    return { url: b.url, size: file.size, mime: file.type };
  }
  const fd = new FormData();
  fd.append('file', file);
  const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Yükleme başarısız');
  return r.json();
}
