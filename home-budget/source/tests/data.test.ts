import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createBackup, readBackup } from '../src/data/backup';
import { emptyData, newId } from '../src/data/defaults';
import { Store, VERSIONS } from '../src/data/db';
import { toTables } from '../src/data/records';
import { addDays, addMonths, isDay, nextDue } from '../src/domain/dates';
import * as F from '../src/domain/finance';
import { parseMoney, plainMoney } from '../src/domain/money';
import type { Data, Tx } from '../src/domain/types';
import { calendarText } from '../src/export/calendar';

const T = '2026-12-15';
let k = 0;
const fresh = () => 'test-' + ++k;
const tx = (o: Partial<Tx>): Tx => ({ id: newId('t'), t: 'exp', a: 1000, date: T, note: '', made: '2026-12-15T10:00:00.000Z', edited: '', cat: 'food', ...o });
const sample = (): Data => {
  const d = { ...emptyData(), open: 500_000, openDate: '2026-12-01' };
  d.cats = d.cats.map((c) => (c.id === 'food' ? { ...c, base: 80_000, lock: true } : c));
  d.debts = [{ id: 'd1', dir: 'owe', who: 'أحمد', origin: 'cash', orig: 70_000, made: T, due: '2026-12-20', note: '' }];
  d.txs = [tx({ id: 't1', a: 18_500, note: 'سوق' }), tx({ id: 't2', t: 'borrow', a: 70_000, debt: 'd1', cat: undefined }), tx({ id: 't3', t: 'pay', a: 20_000, debt: 'd1', cat: undefined })];
  d.bills = [{ id: 'b1', name: 'ماء; بيت', a: 12_000, due: '2026-12-31', base: '2026-12-31', day: 31, freq: 'شهري', note: '' }];
  return d;
};
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

describe('money and dates', () => {
  it('reads what it writes, in Arabic and English digits', () => fc.assert(fc.property(fc.integer({ min: 0, max: 999_999_999_999 }), (f) => {
    const s = plainMoney(f).replace(/,/g, '');
    expect(parseMoney(s)).toBe(f);
    expect(parseMoney(s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]!).replace('.', '٫'))).toBe(f);
  })));
  it('refuses unclear amounts', () => { for (const s of ['', '.', '1.2345', 'abc', '-5', '1.2.3', '1e3', '9999999999']) expect(parseMoney(s)).toBeNull(); });
  it('keeps the last day of the month', () => {
    expect(addMonths('2026-12-31', 2)).toBe('2027-02-28');
    expect(nextDue('2027-02-28', 'شهري', 31)).toBe('2027-03-31');
    expect(isDay('2026-02-30')).toBe(false);
    fc.assert(fc.property(fc.integer({ min: -9000, max: 9000 }), (n) => addDays(addDays(T, n), -n) === T));
  });
});

describe('database', () => {
  it('saves, reopens, and keeps every field', async () => {
    const n = fresh(), a = await Store.open(n), d = sample();
    expect(await a.load()).toBeNull();
    await a.save(d, T); a.close();
    const b = await Store.open(n);
    expect(await b.load()).toEqual(plain(d));
    expect(await b.db.table('debtPayments').toArray()).toEqual([{ id: 't3', debtId: 'd1', transactionId: 't3', amount: 20_000, date: T }]);
    expect(await b.save(d, T)).toBe(false);
    b.close();
  });
  it('writes only changes, and keeps the value before and after', async () => {
    const s = await Store.open(fresh()), d = sample();
    await s.save(d, T);
    const before = await s.db.table('auditLog').count();
    const d2 = { ...d, txs: d.txs.map((t) => (t.id === 't1' ? { ...t, a: 9_000 } : t)) };
    await s.save(d2, T);
    await s.save({ ...d2, txs: d2.txs.filter((t) => t.id !== 't1') }, T);
    const log = (await s.db.table('auditLog').toArray()).slice(before);
    expect(log.map((x) => [x.action, x.before.amount, x.after?.amount])).toEqual([['update', 18_500, 9_000], ['delete', 9_000, undefined]]);
  });
  it('a failed write leaves nothing half saved, and the next save completes it', async () => {
    const s = await Store.open(fresh()), d = sample();
    await s.save(d, T);
    const add = s.db.table('auditLog').bulkAdd, d2 = { ...d, txs: [...d.txs, tx({ id: 't9', a: 5 })] };
    s.db.table('auditLog').bulkAdd = () => Dexie.Promise.reject(new Error('full')) as any;
    await expect(s.save(d2, T)).rejects.toThrow('full');
    expect(await s.db.table('transactions').get('t9')).toBeUndefined();
    s.db.table('auditLog').bulkAdd = add;
    await s.save(d2, T);
    expect((await s.db.table('transactions').get('t9')).amount).toBe(5);
  });
  it('a new salary keeps the plan of the earlier month as history', async () => {
    const n = fresh(), s = await Store.open(n), d = sample();
    await s.save(d, T);
    const d2 = { ...d, txs: [...d.txs, tx({ id: 't8', t: 'inc', src: 'salary', cat: undefined, a: 700_000, date: '2026-12-25', cyc: true })], cats: d.cats.map((c) => (c.id === 'food' ? { ...c, base: 99_000 } : c)) };
    await s.save(d2, '2026-12-25');
    expect((await s.db.table('budgetAllocations').toArray()).map((x) => [x.id, x.plannedAmount]).sort()).toEqual([['2026-12-01:food', 80_000], ['2026-12-25:food', 99_000]]);
    // removing that salary goes back to the first month and still loads the latest plan
    await s.save({ ...d2, txs: d.txs }, '2026-12-25'); s.close();
    expect((await (await Store.open(n)).load())!.cats.find((c) => c.id === 'food')!.base).toBe(99_000);
  });
  it('an update of the structure keeps the data and stores a safety copy first', async () => {
    const n = fresh(), a = await Store.open(n), d = sample();
    await a.save(d, T); a.close();
    const b = await Store.open(n, [...VERSIONS, { version: 2, stores: { transactions: 'id, date, type, categoryId, debtId, billId, note' }, upgrade: (t) => t.table('transactions').toCollection().modify((r: any) => { r.extra = 1; }) }]);
    expect(b.db.verno).toBe(2);
    expect(F.calculateBalance((await b.load())!)).toBe(F.calculateBalance(d));
    const copy = (await b.safetyCopies())[0]!;
    expect([copy.schema, copy.tables.transactions!.length, copy.tables.transactions![0]!.extra]).toEqual([1, 3, undefined]);
    b.close();
  });
});

describe('backup', () => {
  it('moves everything to another device', async () => {
    const a = await Store.open(fresh()), d = sample();
    await a.save(d, T);
    const { text, file } = await createBackup(await a.readTables());
    expect(file.counts.transactions).toBe(3);
    const got = await readBackup(text), b = await Store.open(fresh());
    await b.replaceAll(got.file.tables, 'x');
    expect(await b.load()).toEqual(plain(d));
    expect(got.data).toEqual(plain(d));
  });
  it('restoring and wiping keep a safety copy', async () => {
    const a = await Store.open(fresh()), d = sample();
    await a.save(d, T);
    await a.replaceAll(null, 'قبل مسح البيانات');
    expect(await a.load()).toBeNull();
    const c = (await a.safetyCopies())[0]!;
    expect([c.reason, c.tables.transactions!.length]).toEqual(['قبل مسح البيانات', 3]);
    for (let i = 0; i < 5; i++) { await a.save({ ...d }, T); await a.replaceAll(null, 'n' + i); }
    expect((await a.safetyCopies()).length).toBe(3);
  });
  it('refuses damaged, foreign, newer or inconsistent files', async () => {
    const t = toTables(sample(), ['2026-12-01', '2026-12-31']), ok = (await createBackup(t)).text;
    await expect(readBackup(ok.slice(0, 500))).rejects.toThrow('ناقص');
    await expect(readBackup('{"a":1}')).rejects.toThrow('ليس نسخة');
    await expect(readBackup(ok.replace('"format":1', '"format":9'))).rejects.toThrow('أحدث');
    await expect(readBackup(ok.replace('18500', '18501'))).rejects.toThrow('تغيّر');
    const bad = async (f: (x: any) => void) => { const x = plain(t); f(x); return readBackup((await createBackup(x)).text); };
    await expect(bad((x) => (x.transactions[0].amount = 1.5))).rejects.toThrow('مبلغ');
    await expect(bad((x) => (x.transactions[0].categoryId = 'zz'))).rejects.toThrow('بند');
    await expect(bad((x) => (x.transactions[2].amount = 99_000_000))).rejects.toThrow('أكبر من الدين');
    await expect(bad((x) => x.debts.pop())).rejects.toThrow('ذمة');
    await expect(bad((x) => x.transactions.push(x.transactions[0]))).rejects.toThrow('مكررة');
    await expect(bad((x) => (x.settings[0].openingDate = '2026-13-01'))).rejects.toThrow('الافتتاحي');
  });
});

describe('calendar', () => {
  it('writes a valid repeating reminder', () => {
    const s = calendarText(sample(), new Date('2026-12-15T10:00:00Z')), lines = s.split('\r\n');
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    const un = s.replace(/\r\n /g, '');
    for (const x of ['DTSTART;VALUE=DATE:20261231', 'DTEND;VALUE=DATE:20270101', 'RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30,31;BYSETPOS=-1', 'TRIGGER:-P3D\r', 'SUMMARY:فاتورة ماء\\; بيت', 'DTSTAMP:20261215T100000Z']) expect(un).toContain(x);
  });
});

describe('financial layer', () => {
  it('monthly allowance is the same money as the daily one', () => {
    const d = sample(), x = F.calculateDailyAllowance(d, T);
    expect(F.calculateMonthlyAllowance(d, T)).toBe(x.avail);
    expect(x.avail).toBe(x.bal - x.bills - x.debts - x.held);
    expect(x.bal).toBe(500_000 - 18_500 + 70_000 - 20_000);
    expect([x.bills, x.debts, x.held]).toEqual([12_000, 50_000, 61_500]);
  });
});

describe('exports', () => {
  it('PDF text: dates, signs and Latin words keep their direction', async () => {
    const { visualRuns, pdfBytes } = await import('../src/export/pdf');
    expect(visualRuns('من 2026-12-01 إلى 2026-12-31').map((x) => x.trim())).toEqual(['2026-12-31', 'إلى', '2026-12-01', 'من']);
    expect(visualRuns('-20.000')).toEqual(['-20.000']);
    expect(visualRuns('فاتورة Zain (بيت)').map((x) => x.trim()).filter(Boolean)).toEqual([')بيت(', 'Zain', 'فاتورة']) // brackets are mirrored here and turned back by the font engine;
    const { readFileSync } = await import('node:fs'), f = { regular: readFileSync('public/fonts/Regular.ttf'), bold: readFileSync('public/fonts/SemiBold.ttf') };
    const d = sample();
    d.txs = [...d.txs, ...Array.from({ length: 120 }, (_, i) => tx({ id: newId('t'), a: 1000 + i, date: addDays('2026-12-02', i % 12), note: i % 2 ? 'زيت (5W-30) ومنظف' : 'ملاحظة طويلة جداً تتجاوز عرض العمود المخصص لها في الجدول ' + i }))];
    const b = await pdfBytes(d, { kind: 'month', title: 'التقرير الشهري', range: ['2026-12-01', T], today: T }, f);
    expect(b.length).toBeGreaterThan(20_000);
    if (process.env.PDF_OUT) (await import('node:fs')).writeFileSync(process.env.PDF_OUT, b);
  });
  it('Excel totals match the financial layer', async () => {
    const { excelSheets } = await import('../src/export/excel'), d = sample(), r = ['2026-12-01', T] as const, s = excelSheets(d, r, T);
    const last = (n: string) => s.find((x) => x.sheet === n)!.data.at(-1)!.find((c) => typeof (c as any)?.value === 'number') as any;
    expect(last('المصروفات').value).toBe(F.calculateTotalExpenses(d, r) / 1000);
    expect(last('كل العمليات').value).toBe(F.calculateNetCashFlow(d, r) / 1000);
  });
});

describe('years of data', () => {
  it('5000 operations open and draw quickly', async () => {
    const { Controller } = await import('../src/app/Controller');
    const s = await Store.open(fresh()), d = { ...sample(), openDate: '2023-12-01' };
    d.txs = [...d.txs, ...Array.from({ length: 5000 }, (_, i) => tx({ id: newId('t'), a: 100 + i, date: addDays('2023-12-02', Math.floor(i / 5)), ...(i % 150 === 0 ? { t: 'inc' as const, src: 'salary', cat: undefined, cyc: true, a: 700_000 } : {}) }))];
    await s.save(d, T);
    const t0 = performance.now(), back = (await s.load())!, t1 = performance.now(), c: any = new Controller({ data: back, today: T });
    c.view(); c.state.per = 'custom'; c.state.from = '2023-12-01'; c.state.to = T;
    const t2 = performance.now(); c.view(); const t3 = performance.now();
    console.log(`load ${Math.round(t1 - t0)}ms, home over 3 years ${Math.round(t3 - t2)}ms`);
    expect(t3 - t2).toBeLessThan(500);
  });
});
