import writeXlsx from 'write-excel-file/universal-single-thread';
import {
  calculateAvailableBudget,
  calculateBalance,
  calculateBudgetFunding,
  calculateNetCashFlow,
  calculateOutstandingDebts,
  calculateTotalExpenses,
  calculateTotalIncome,
  debtLeft,
  effect,
  financialMonth,
  inRange,
} from '../domain/finance';
import { addDays } from '../domain/dates';
import type { Data, Day, Range } from '../domain/types';
import { debtStatus, itemName, KIND, newest, ORIGIN } from './labels';

type Cell = Record<string, unknown> | null;
const text = (v: string, o = {}): Cell => ({ value: v || '', type: String, align: 'right', alignVertical: 'center', wrap: true, ...o });
const money = (f: number, o = {}): Cell => ({ value: f / 1000, type: Number, format: '#,##0.000', align: 'right', ...o });
const date = (s: Day | ''): Cell =>
  s ? { value: new Date(s + 'T00:00:00Z'), type: Date, format: 'yyyy-mm-dd', align: 'right' } : text('');
const head = (l: string[]): Cell[] =>
  l.map((v) => text(v, { fontWeight: 'bold', backgroundColor: '#0A6A4B', textColor: '#FFFFFF', height: 24 }));
const total = (label: string, sum: number, before: number, after: number): Cell[] => [
  text(label, { fontWeight: 'bold' }),
  ...Array(before).fill(null),
  money(sum, { fontWeight: 'bold' }),
  ...Array(after).fill(null),
];
const sheet = (name: string, widths: number[], rows: Cell[][], sticky = 1) => ({
  sheet: name,
  data: rows,
  columns: widths.map((width) => ({ width })),
  rightToLeft: true,
  stickyRowsCount: sticky,
});

/** The records of the chosen period, plus the state of debts, budget and bills today. */
export function excelSheets(d: Data, r: Range, today: Day) {
  const txs = d.txs.filter((t) => inRange(t, r)).sort(newest),
    inc = txs.filter((t) => t.t === 'inc'),
    exp = txs.filter((t) => t.t === 'exp');
  const month = financialMonth(d, today),
    fund = calculateBudgetFunding(d, today),
    av = calculateAvailableBudget(d, today);
  const income = calculateTotalIncome(d, r),
    spent = calculateTotalExpenses(d, r),
    net = calculateNetCashFlow(d, r);
  const start = d.openDate && r[0] <= d.openDate ? (d.open ?? 0) : calculateBalance(d, addDays(r[0], -1));
  const line = (n: string, f: number, bold = false): Cell[] => [
    text(n, bold ? { fontWeight: 'bold' } : {}),
    money(f, bold ? { fontWeight: 'bold' } : {}),
  ];
  return [
    sheet(
      'ملخص مالي',
      [38, 18],
      [
        [text('Home Budget', { fontWeight: 'bold', fontSize: 14 }), null],
        [text('من'), date(r[0])],
        [text('إلى'), date(r[1])],
        [null, null],
        head(['البيان', 'المبلغ JOD']),
        line('الرصيد أول الفترة', start),
        line('الإيرادات', income),
        line('المصروفات', spent),
        line('الإيرادات ناقص المصروفات', income - spent),
        line('حركة الذمم', net - income + spent),
        line('صافي التدفق النقدي', net),
        line('الرصيد آخر الفترة', calculateBalance(d, r[1]), true),
        [null, null],
        head(['الوضع اليوم', 'المبلغ JOD']),
        line('الرصيد الحالي', av.bal),
        line('فواتير غير مدفوعة', av.bills),
        line('ديون عليك مستحقة', av.debts),
        line('مبالغ محجوزة', av.held),
        line('المتاح للتوزيع', av.avail, true),
        line('مستحق لك', calculateOutstandingDebts(d, 'due')),
        line('مستحق عليك', calculateOutstandingDebts(d, 'owe')),
      ],
      0,
    ),
    sheet(
      'الإيرادات',
      [14, 30, 16, 40],
      [
        head(['التاريخ', 'البند', 'المبلغ JOD', 'ملاحظة']),
        ...inc.map((t) => [date(t.date), text(itemName(d, t)), money(t.a), text(t.note)]),
        total('المجموع', income, 1, 1),
      ],
    ),
    sheet(
      'المصروفات',
      [14, 30, 16, 40],
      [
        head(['التاريخ', 'البند', 'المبلغ JOD', 'ملاحظة']),
        ...exp.map((t) => [date(t.date), text(itemName(d, t)), money(t.a), text(t.note)]),
        total('المجموع', spent, 1, 1),
      ],
    ),
    sheet(
      'كل العمليات',
      [14, 16, 34, 16, 40],
      [
        head(['التاريخ', 'النوع', 'البيان', 'أثرها على الرصيد', 'ملاحظة']),
        ...txs.map((t) => [date(t.date), text(KIND[t.t]), text(itemName(d, t)), money(effect(t)), text(t.note)]),
        total('صافي التدفق النقدي', net, 2, 1),
      ],
    ),
    sheet(
      'الذمم',
      [26, 12, 18, 16, 16, 14, 14, 12, 34],
      [
        head(['الاسم', 'النوع', 'الأصل', 'المبلغ الأصلي', 'المتبقي', 'التسجيل', 'الاستحقاق', 'الحالة', 'ملاحظة']),
        ...d.debts.map((x) => [
          text(x.who),
          text(x.dir === 'owe' ? 'عليك' : 'لك'),
          text(ORIGIN[x.origin]),
          money(x.orig),
          money(debtLeft(d, x)),
          date(x.made),
          date(x.due),
          text(debtStatus(d, x, today)),
          text(x.note),
        ]),
      ],
    ),
    sheet(
      'دفعات الذمم',
      [14, 26, 14, 16, 40],
      [
        head(['التاريخ', 'الاسم', 'النوع', 'المبلغ JOD', 'ملاحظة']),
        ...d.txs
          .filter((t) => t.t === 'pay' || t.t === 'col')
          .sort(newest)
          .map((t) => [
            date(t.date),
            text(d.debts.find((x) => x.id === t.debt)?.who ?? ''),
            text(t.t === 'pay' ? 'سداد' : 'تحصيل'),
            money(t.a),
            text(t.note),
          ]),
      ],
    ),
    sheet(
      'الميزانية',
      [30, 16, 16, 16, 16, 14],
      [
        head(['البند', 'الخطة الشهرية', 'المموّل', 'المصروف', 'الباقي', 'محجوز شهرياً']),
        ...[...d.cats]
          .sort((a, b) => a.p - b.p)
          .map((c) => ({ c, s: calculateTotalExpenses(d, month, c.id) }))
          .filter(({ c, s }) => c.base || s)
          .map(({ c, s }) => [
            text(c.name),
            money(c.base ?? 0),
            money(fund.alloc[c.id] ?? 0),
            money(s),
            money((fund.alloc[c.id] ?? 0) - s),
            text(c.lock ? 'نعم' : 'لا'),
          ]),
      ],
    ),
    sheet(
      'الفواتير',
      [26, 16, 14, 16, 40],
      [
        head(['الفاتورة', 'القيمة المتوقعة', 'الاستحقاق', 'التكرار', 'ملاحظة']),
        ...[...d.bills]
          .sort((a, b) => a.due.localeCompare(b.due))
          .map((b) => [text(b.name), money(b.a), date(b.due), text(b.freq), text(b.note)]),
      ],
    ),
  ];
}
export async function excelBlob(d: Data, r: Range, today: Day): Promise<Blob> {
  return writeXlsx(excelSheets(d, r, today) as any, { fontFamily: 'Arial', fontSize: 11 }).toBlob();
}
