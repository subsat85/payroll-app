import type { Data, Debt, Tx, TxKind } from '../domain/types';
import { debtLeft } from '../domain/finance';

export const KIND: Record<TxKind, string> = {
  exp: 'مصروف',
  inc: 'إيراد',
  pay: 'سداد دين',
  col: 'تحصيل دين',
  lend: 'دين لك',
  borrow: 'دين عليك',
};
export const ORIGIN: Record<Debt['origin'], string> = { cash: 'نقدي', credit: 'شراء بالدين', prior: 'سابق للتطبيق' };
export function itemName(d: Data, t: Tx): string {
  const c = [...d.cats, ...d.srcs].find((x) => x.id === (t.cat ?? t.src));
  if (c) return c.name + (t.sub ? '، ' + (c.subs.find((x) => x.id === t.sub)?.name ?? '') : '');
  return KIND[t.t] + '، ' + (d.debts.find((x) => x.id === t.debt)?.who ?? '');
}
export function debtStatus(d: Data, x: Debt, today: string): string {
  if (debtLeft(d, x) === 0) return 'مسددة';
  return x.due && x.due < today ? 'متأخرة' : 'نشطة';
}
export const newest = (a: Tx, b: Tx): number => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1);
