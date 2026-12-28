/**
 * Financial layer. Pure functions of the recorded data and today's date.
 * Nothing here is stored: balances, limits and debt remainders are always derived from the operations.
 */
import { addDays, addMonths, dayNumber, nextDue, weekday } from './dates';
import type { Bill, Data, Day, Debt, Fils, Item, Range, Tx } from './types';

const SIGN: Record<Tx['t'], 1 | -1> = { exp: -1, pay: -1, lend: -1, inc: 1, col: 1, borrow: 1 };
const sum = <T>(l: readonly T[], f: (x: T) => number): number => l.reduce((s, x) => s + f(x), 0);

/** What an operation does to the one total balance. */
export const effect = (t: Tx): Fils => SIGN[t.t] * t.a;
export const inRange = (t: Tx, r: Range): boolean => t.date >= r[0] && t.date <= r[1];
export const isSalary = (d: Data, id?: string): boolean => !!d.srcs.find((c) => c.id === id)?.sal;

// ---------- totals
export const calculateBalance = (d: Data, upto?: Day): Fils =>
  (d.open ?? 0) +
  sum(
    d.txs.filter((t) => !upto || t.date <= upto),
    effect,
  );
export const calculateTotalIncome = (d: Data, r: Range): Fils =>
  sum(
    d.txs.filter((t) => t.t === 'inc' && inRange(t, r)),
    (t) => t.a,
  );
export const calculateTotalExpenses = (d: Data, r: Range, item?: string): Fils =>
  sum(
    d.txs.filter((t) => t.t === 'exp' && inRange(t, r) && (!item || t.cat === item)),
    (t) => t.a,
  );
/** Everything that moved the balance, debts included. */
export const calculateNetCashFlow = (d: Data, r: Range): Fils =>
  sum(
    d.txs.filter((t) => inRange(t, r)),
    effect,
  );

// ---------- debts
export const debtLeft = (d: Data, x: Debt): Fils =>
  x.orig -
  sum(
    d.txs.filter((t) => t.debt === x.id && (t.t === 'pay' || t.t === 'col')),
    (t) => t.a,
  );
export const calculateOutstandingDebts = (d: Data, dir: Debt['dir']): Fils =>
  sum(
    d.debts.filter((x) => x.dir === dir),
    (x) => debtLeft(d, x),
  );

// ---------- financial month: starts on the day the salary is entered
export function cycles(d: Data, today: Day): Day[] {
  const o = d.openDate ?? today;
  return [...new Set([o, ...d.txs.filter((t) => t.cyc && t.date > o && t.date <= today).map((t) => t.date)])].sort();
}
/** exp: a date the user gave, est: one month from the start, late: no salary yet, so a rolling 7 days */
export interface CycleEnd {
  end: Day;
  why: 'exp' | 'est' | 'late';
  next: Day | '';
}
export function cycleEnd(d: Data, today: Day): CycleEnd {
  const all = [...d.expected.filter((x) => isSalary(d, x.src)).map((x) => x.date), ...(d.payday ? [d.payday] : [])].sort();
  const next = all.find((x) => x > today);
  if (next) return { end: addDays(next, -1), why: 'exp', next };
  const est = addDays(addMonths(cycles(d, today).at(-1)!, 1), -1);
  return !all.some((x) => x <= today) && est >= today
    ? { end: est, why: 'est', next: '' }
    : { end: addDays(today, 6), why: 'late', next: '' };
}
/** 0: the current financial month, -1: the previous one, 1: an estimate of the next one */
export function financialMonth(d: Data, today: Day, offset: -1 | 0 | 1 = 0): Range {
  const c = cycles(d, today),
    n = c.length - 1,
    end = cycleEnd(d, today).end;
  if (offset === 0) return [c[n]!, end];
  if (offset === 1) {
    const a = addDays(end, 1);
    return [a, addDays(addMonths(a, 1), -1)];
  }
  return n ? [c[n - 1]!, addDays(c[n]!, -1)] : [addDays(c[0]!, -30), addDays(c[0]!, -1)];
}

// ---------- commitments
export function billOccurrences(b: Bill, end: Day): number {
  let n = b.due <= end ? 1 : 0;
  for (let x = nextDue(b.base, b.freq, b.day); x <= end && n < 400; x = nextDue(x, b.freq, b.day)) n++;
  return n;
}
export const calculateUpcomingBills = (d: Data, end: Day): Fils =>
  sum(
    d.bills.filter((b) => b.due <= end),
    (b) => b.a * billOccurrences(b, end),
  );
export const dueDebts = (d: Data, end: Day): Debt[] =>
  d.debts.filter((x) => x.dir === 'owe' && !!x.due && x.due <= end && debtLeft(d, x) > 0);

// ---------- budget
export interface Funding {
  pool: Fils;
  left: Fils;
  alloc: Record<string, Fils>;
}
/** The month's money funds each item's plan in priority order. A plan is never an expense. */
export function calculateBudgetFunding(d: Data, today: Day): Funding {
  const m = financialMonth(d, today);
  const start = d.openDate && d.openDate >= m[0] ? (d.open ?? 0) : calculateBalance(d, addDays(m[0], -1));
  const pool = Math.max(0, start + calculateTotalIncome(d, m));
  const alloc: Record<string, Fils> = {};
  let left = pool;
  for (const c of [...d.cats].sort((a, b) => a.p - b.p)) {
    alloc[c.id] = Math.min(c.base ?? 0, left);
    left -= alloc[c.id]!;
  }
  return { pool, left, alloc };
}
/** What is still set aside for an item that is reserved every month. */
export const itemReserve = (d: Data, c: Item, alloc: Funding['alloc'], month: Range): Fils =>
  c.lock ? Math.max(0, (alloc[c.id] ?? 0) - calculateTotalExpenses(d, month, c.id)) : 0;

export interface Available {
  bal: Fils;
  bills: Fils;
  debts: Fils;
  held: Fils;
  avail: Fils;
}
/** Available = current balance - unpaid bills - debts due - reserved amounts, all within the cycle. */
export function calculateAvailableBudget(d: Data, today: Day): Available {
  const month = financialMonth(d, today),
    end = month[1],
    { alloc } = calculateBudgetFunding(d, today);
  const bal = calculateBalance(d),
    bills = calculateUpcomingBills(d, end);
  const debts = sum(dueDebts(d, end), (x) => debtLeft(d, x));
  const held = sum(d.cats, (c) => itemReserve(d, c, alloc, month)) + sum(d.rsv, (r) => r.a);
  return { bal, bills, debts, held, avail: bal - bills - debts - held };
}
/** Today's spending that came out of the available money, not out of a bill or a reserve. */
export const flexibleToday = (d: Data, today: Day): Fils =>
  sum(
    d.txs.filter((t) => t.t === 'exp' && t.date === today && !t.bill && !t.rsv && !d.cats.find((c) => c.id === t.cat)?.lock),
    (t) => t.a,
  );

export interface Daily extends Available {
  spent: Fils;
  left: number;
  start: Fils;
  daily: Fils;
  today: Fils;
  next: Fils;
}
export function calculateDailyAllowance(d: Data, today: Day): Daily {
  const v = calculateAvailableBudget(d, today),
    spent = flexibleToday(d, today);
  const left = dayNumber(financialMonth(d, today)[1]) - dayNumber(today) + 1;
  const start = v.avail + spent,
    daily = start > 0 ? Math.floor(start / left) : 0;
  return { ...v, spent, left, start, daily, today: daily - spent, next: left > 1 ? Math.max(0, Math.floor(v.avail / (left - 1))) : 0 };
}
/** The next 7 days, or the days left if fewer. A part of the same available money, never an extra amount. */
export function calculateWeeklyAllowance(x: Daily): { n: number; limit: Fils; v: Fils } {
  const n = Math.min(7, x.left),
    limit = x.daily * n;
  return { n, limit, v: limit - x.spent };
}
/** Until the end of the cycle: all that is available. */
export const calculateMonthlyAllowance = (d: Data, today: Day): Fils => calculateAvailableBudget(d, today).avail;

export function weekRange(d: Data, today: Day): Range {
  const a = addDays(today, -((weekday(today) - d.weekStart + 7) % 7));
  return [a, addDays(a, 6)];
}
export interface Forecast {
  ready: boolean;
  avg: Fils;
  rest: number;
  end: Fils;
  exp: Fils;
}
export function forecast(d: Data, today: Day): Forecast {
  const v = calculateAvailableBudget(d, today),
    [from0, to] = financialMonth(d, today);
  const from = d.openDate && d.openDate > from0 ? d.openDate : from0;
  const elapsed = dayNumber(today) - dayNumber(from) + 1,
    rest = dayNumber(to) - dayNumber(today);
  const flex = sum(
    d.txs.filter((t) => t.t === 'exp' && !t.bill && !t.rsv && t.cat !== 'bills' && t.date >= from0 && t.date <= today),
    (t) => t.a,
  );
  const ready = elapsed >= 3,
    avg = ready ? Math.floor(flex / elapsed) : 0,
    end = v.bal - v.bills - v.debts - avg * rest;
  return {
    ready,
    avg,
    rest,
    end,
    exp:
      end +
      sum(
        d.expected.filter((e) => e.date <= to),
        (e) => e.a,
      ),
  };
}
