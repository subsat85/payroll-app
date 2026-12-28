import { isDay } from '../domain/dates';
import type { Data } from '../domain/types';
import { fromTables, TABLES, TX_TYPES, type Rec, type Tables } from './records';

export const FORMAT = 1;
export interface BackupFile {
  app: 'home-budget';
  format: number;
  createdAt: string;
  checksum: string;
  counts: Record<string, number>;
  tables: Tables;
}
export class BackupError extends Error {}

export async function sha256(text: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const countAll = (t: Tables) => Object.fromEntries(TABLES.map((n) => [n, t[n].length]));

export async function createBackup(tables: Tables, now = new Date()): Promise<{ text: string; file: BackupFile }> {
  const file: BackupFile = {
    app: 'home-budget',
    format: FORMAT,
    createdAt: now.toISOString(),
    checksum: await sha256(JSON.stringify(tables)),
    counts: countAll(tables),
    tables,
  };
  return { text: JSON.stringify(file), file };
}

/** Checks a file completely before anything on the device is touched. */
export async function readBackup(text: string): Promise<{ file: BackupFile; data: Data }> {
  let f: BackupFile;
  try {
    f = JSON.parse(text);
  } catch {
    throw new BackupError('الملف ليس نسخة احتياطية صالحة، أو أنه ناقص.');
  }
  if (!f || typeof f !== 'object' || f.app !== 'home-budget' || !f.tables) throw new BackupError('هذا الملف ليس نسخة من Home Budget.');
  if (!(f.format >= 1 && f.format <= FORMAT)) throw new BackupError('النسخة من إصدار أحدث. حدّث التطبيق ثم أعد المحاولة.');
  for (const n of TABLES) if (!Array.isArray(f.tables[n])) throw new BackupError('النسخة ناقصة: ' + n);
  if ((await sha256(JSON.stringify(f.tables))) !== f.checksum) throw new BackupError('محتوى الملف تغيّر بعد إنشائه، فلن نستعيده.');
  const p = findProblem(f.tables);
  if (p) throw new BackupError('بيانات النسخة غير متطابقة: ' + p);
  return { file: f, data: fromTables(f.tables) };
}

/** Returns the first inconsistency in Arabic, or null. */
export function findProblem(t: Tables): string | null {
  const money = (x: unknown) => Number.isSafeInteger(x) && (x as number) >= 0,
    text = (x: unknown) => typeof x === 'string';
  const ids = (l: Rec[]) => new Set(l.map((r) => r.id));
  for (const n of TABLES) {
    if (t[n].some((r) => !r || typeof r !== 'object' || !text(r.id) || !r.id)) return 'سجل بلا معرّف';
    if (ids(t[n]).size !== t[n].length) return 'سجلات مكررة';
  }
  const s = t.settings[0];
  if (t.settings.length !== 1 || !s || s.id !== 'main' || !money(s.openingBalance) || !isDay(s.openingDate)) return 'الرصيد الافتتاحي';
  if (![0, 1, 6].includes(s.weekStart) || !money(s.reminderDays) || (s.nextPayday && !isDay(s.nextPayday))) return 'الإعدادات';
  const cat = new Map(t.categories.map((c) => [c.id, c])),
    debts = new Map(t.debts.map((d) => [d.id, d]));
  if (
    t.categories.some(
      (c) => !text(c.name) || !c.name || !['expense', 'income'].includes(c.kind) || (c.parentId && cat.get(c.parentId)?.kind !== c.kind),
    )
  )
    return 'البنود';
  if (!cat.has('bills')) return 'بند الفواتير';
  if (
    t.debts.some(
      (d) =>
        !money(d.originalAmount) ||
        !d.originalAmount ||
        !['owe', 'due'].includes(d.direction) ||
        !['cash', 'credit', 'prior'].includes(d.origin) ||
        !text(d.person) ||
        !isDay(d.openedOn) ||
        (d.dueDate && !isDay(d.dueDate)),
    )
  )
    return 'الذمم';
  const paid = new Map<string, number>();
  for (const x of t.transactions) {
    if (!TX_TYPES.includes(x.type) || !money(x.amount) || !x.amount || !isDay(x.date)) return 'عملية بمبلغ أو تاريخ غير صحيح';
    if (x.date < s.openingDate) return 'عملية قبل تاريخ الرصيد الافتتاحي';
    if (x.type === 'expense' || x.type === 'income') {
      if (cat.get(x.categoryId)?.kind !== x.type) return 'عملية بلا بند معروف';
      continue;
    }
    const d = debts.get(x.debtId);
    if (!d || (d.direction === 'owe') !== ['debtPayment', 'debtBorrowed'].includes(x.type)) return 'عملية ذمم بلا ذمة';
    if (x.type === 'debtPayment' || x.type === 'debtCollection') paid.set(d.id, (paid.get(d.id) ?? 0) + x.amount);
  }
  for (const [id, a] of paid) if (a > debts.get(id)!.originalAmount) return 'دفعات أكبر من الدين';
  if (
    t.recurringBills.some(
      (b) => !text(b.name) || !money(b.expectedAmount) || !isDay(b.nextDue) || !isDay(b.scheduledDue) || !text(b.frequency),
    )
  )
    return 'الفواتير';
  if (t.expectedIncome.some((e) => !money(e.amount) || !isDay(e.date) || cat.get(e.categoryId)?.kind !== 'income')) return 'الدخل المتوقع';
  if (t.reservations.some((r) => !money(r.amount) || !text(r.name))) return 'المبالغ المحجوزة';
  if (t.budgets.some((b) => !isDay(b.periodStart)) || t.budgetAllocations.some((a) => !money(a.plannedAmount) || !cat.has(a.categoryId)))
    return 'الميزانية';
  return null;
}
