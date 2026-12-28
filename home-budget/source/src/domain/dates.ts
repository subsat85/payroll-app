import type { Day } from './types';

/** Calendar arithmetic on YYYY-MM-DD strings. No time zone can shift a stored date. */
export const dayNumber = (s: Day): number => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / 864e5;
};
export const fromDayNumber = (n: number): Day => new Date(n * 864e5).toISOString().slice(0, 10);
export const addDays = (s: Day, n: number): Day => fromDayNumber(dayNumber(s) + n);
export const weekday = (s: Day): number => new Date(dayNumber(s) * 864e5).getUTCDay();

/** Day `d` of month index `k` (year*12 + month), clamped to the month's last day. */
export function dayOfMonth(k: number, d: number): Day {
  const y = Math.floor(k / 12),
    m = k - y * 12;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
export function addMonths(s: Day, n: number, anchor?: number): Day {
  const [y, m, d] = s.split('-').map(Number);
  return dayOfMonth(y! * 12 + m! - 1 + n, anchor ?? d!);
}
export function isDay(s: unknown): s is Day {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(dayNumber(s)) && fromDayNumber(dayNumber(s)) === s;
}
/** Today in Jordan, whatever the device's own time zone. */
export const todayInAmman = (): Day =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const MONTHS: Record<string, number> = { شهري: 1, 'كل شهرين': 2, 'ربع سنوي': 3, سنوي: 12 };
/** Next due date. `anchor` keeps "the 31st" as the 31st after a short month. */
export function nextDue(date: Day, freq: string, anchor: number): Day {
  const n = MONTHS[freq];
  if (n) return addMonths(date, n, anchor);
  if (freq === 'أسبوعي') return addDays(date, 7);
  const every = /\d+/.exec(freq);
  return addDays(date, Math.max(1, Number(every ? every[0] : 30)));
}
