import type { Bill, Data } from '../domain/types';
import { addDays } from '../domain/dates';
import { plainMoney } from '../domain/money';

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
/** Calendar lines may not exceed 75 bytes; longer ones continue on the next line after a space. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '',
    size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}
function rule(b: Bill): string {
  const d = Number(b.base.slice(8));
  const n = { شهري: 1, 'كل شهرين': 2, 'ربع سنوي': 3, سنوي: 12 }[b.freq];
  // "the 31st" means the last day in shorter months
  if (n)
    return (
      `FREQ=MONTHLY;INTERVAL=${n};` +
      (b.day > 28 ? `BYMONTHDAY=${Array.from({ length: b.day - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : `BYMONTHDAY=${b.day || d}`)
    );
  if (b.freq === 'أسبوعي') return 'FREQ=WEEKLY';
  return `FREQ=DAILY;INTERVAL=${Math.max(1, Number(/\d+/.exec(b.freq)?.[0] ?? 30))}`;
}
export function calendarText(d: Data, now = new Date()): string {
  const day = (s: string) => s.replace(/-/g, ''),
    stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Home Budget//AR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:فواتير Home Budget'];
  for (const b of d.bills) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.id}@home-budget`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(b.due)}`,
      `DTEND;VALUE=DATE:${day(addDays(b.due, 1))}`,
      `RRULE:${rule(b)}`,
      `SUMMARY:${esc('فاتورة ' + b.name)}`,
      `DESCRIPTION:${esc('القيمة المتوقعة ' + plainMoney(b.a) + ' JOD' + (b.note ? '. ' + b.note : ''))}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(b.name)}`,
      `TRIGGER:${d.remind ? `-P${d.remind}DT0H` : 'PT0S'}`.replace(/DT0H$/, 'D'),
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(b.name)}`,
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
