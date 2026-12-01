import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';
import { Redis } from '@upstash/redis';
import type { Db } from './types';
import { seedDb } from './defaults';

const KEY = 'cengeltv:db';
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function redis(): Redis | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function storageMode(): 'redis' | 'file' {
  return redis() ? 'redis' : 'file';
}

/** Fill in fields added in later versions so old data keeps working. */
function migrate(db: Db): Db {
  const seed = seedDb();
  db.settings = { ...seed.settings, ...db.settings, offsets: { ...seed.settings.offsets, ...(db.settings?.offsets || {}) } };
  for (const k of ['screens', 'contents', 'playlists', 'dutyCards', 'gorevler', 'program', 'sozler'] as const) {
    if (!Array.isArray(db[k])) (db as any)[k] = [];
  }
  if (!Array.isArray(db.imams) || db.imams.length !== 7) db.imams = seed.imams;
  return db;
}

export async function getDb(): Promise<Db> {
  const r = redis();
  if (r) {
    const v = await r.get<Db>(KEY);
    if (v) return migrate(v);
    const s = seedDb();
    await r.set(KEY, s);
    return s;
  }
  try {
    return migrate(JSON.parse(await fs.readFile(DB_FILE, 'utf8')));
  } catch {
    const s = seedDb();
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(s, null, 2));
    return s;
  }
}

export async function saveDb(next: Db): Promise<Db> {
  const cur = await getDb();
  next.version = (cur.version || 0) + 1;
  next.updatedAt = new Date().toISOString();
  const r = redis();
  if (r) await r.set(KEY, next);
  else {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = DB_FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(next, null, 2));
    await fs.rename(tmp, DB_FILE);
  }
  return next;
}

/* Screen heartbeats are kept apart from the main document so polling never rewrites it. */
const seenMem = new Map<string, number>();
export async function markSeen(screenId: string) {
  const r = redis();
  const t = Date.now();
  if (r) await r.hset('cengeltv:seen', { [screenId]: t });
  else seenMem.set(screenId, t);
}
export async function getSeen(): Promise<Record<string, number>> {
  const r = redis();
  if (r) return ((await r.hgetall<Record<string, number>>('cengeltv:seen')) || {}) as Record<string, number>;
  return Object.fromEntries(seenMem);
}

/* Media */
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export function blobEnabled() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}
