// Works in both the edge middleware and node routes (Web Crypto).
export const COOKIE = 'ctv_oturum';

export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'cengel');
}

export async function sessionToken(): Promise<string> {
  const secret = process.env.AUTH_SECRET || 'yerel-gelistirme-anahtari';
  const data = new TextEncoder().encode(`${adminPassword()}::${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isValidSession(value: string | undefined): Promise<boolean> {
  if (!value || !adminPassword()) return false;
  return value === (await sessionToken());
}
