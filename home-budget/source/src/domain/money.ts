import type { Fils } from './types';

const AR = '٠١٢٣٤٥٦٧٨٩',
  FA = '۰۱۲۳۴۵۶۷۸۹';

/** Reads Arabic or English digits with at most three decimals. Returns null for anything it cannot read exactly. */
export function parseMoney(input: unknown): Fils | null {
  const t = String(input ?? '')
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٫,،]/g, '.')
    .replace(/\s|٬/g, '');
  const g = /^(\d{0,9})(?:\.(\d{0,3}))?$/.exec(t);
  if (!g || !t || t === '.') return null;
  return Number(g[1] || 0) * 1000 + Number((g[2] || '').padEnd(3, '0'));
}

/** 18500 -> "18.500" */
export function plainMoney(f: Fils): string {
  const a = Math.abs(f);
  const whole = String(Math.floor(a / 1000)).replace(/\B(?=(\d{3})+$)/g, ',');
  return (f < 0 ? '-' : '') + whole + '.' + String(a % 1000).padStart(3, '0');
}
