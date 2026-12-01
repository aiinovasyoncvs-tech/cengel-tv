import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan';
import type { PrayerKey, Settings } from './types';

export const PRAYER_NAMES: Record<PrayerKey, string> = {
  imsak: 'İmsak', gunes: 'Güneş', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı',
};
export const PRAYER_ORDER: PrayerKey[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];

export interface PrayerTime { key: PrayerKey; name: string; time: Date }

export function prayerTimes(s: Pick<Settings, 'lat' | 'lng' | 'offsets'>, date = new Date()): PrayerTime[] {
  const params = CalculationMethod.Turkey();
  const pt = new PrayerTimes(new Coordinates(s.lat, s.lng), date, params);
  const raw: Record<PrayerKey, Date> = {
    imsak: pt.fajr, gunes: pt.sunrise, ogle: pt.dhuhr, ikindi: pt.asr, aksam: pt.maghrib, yatsi: pt.isha,
  };
  return PRAYER_ORDER.map((k) => ({
    key: k,
    name: PRAYER_NAMES[k],
    time: new Date(raw[k].getTime() + (s.offsets?.[k] || 0) * 60000),
  }));
}

/** Next prayer from now (looks into tomorrow after yatsı). Güneş is not a namaz but is listed. */
export function nextPrayer(s: Settings, now = new Date(), includeGunes = true): PrayerTime {
  const today = prayerTimes(s, now).filter((p) => includeGunes || p.key !== 'gunes');
  const n = today.find((p) => p.time > now);
  if (n) return n;
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  return prayerTimes(s, tm).filter((p) => includeGunes || p.key !== 'gunes')[0];
}

/** Namaz countdown mode: from `before` min before a prayer until `after` min after it. */
export function namazWindow(s: Settings, now = new Date()): { prayer: PrayerTime; phase: 'before' | 'after' } | null {
  if (!s.namazModeEnabled) return null;
  const list = prayerTimes(s, now).filter((p) => p.key !== 'gunes');
  for (const p of list) {
    const diff = (p.time.getTime() - now.getTime()) / 60000;
    if (diff > 0 && diff <= s.namazBefore) return { prayer: p, phase: 'before' };
    if (diff <= 0 && -diff < s.namazAfter) return { prayer: p, phase: 'after' };
  }
  // tomorrow's imsak shortly after midnight case
  const nx = nextPrayer(s, now, false);
  const d = (nx.time.getTime() - now.getTime()) / 60000;
  if (d > 0 && d <= s.namazBefore) return { prayer: nx, phase: 'before' };
  return null;
}

export const hhmm = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
