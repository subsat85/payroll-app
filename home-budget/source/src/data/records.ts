/** Translation between the app's state and the database tables. */
import type { Bill, Data, Debt, Expected, Item, Reservation, SubItem, Tx, TxKind } from '../domain/types';
import { DATA_KEYS } from '../domain/types';

export const TABLES = [
  'settings',
  'transactions',
  'categories',
  'budgets',
  'budgetAllocations',
  'debts',
  'debtPayments',
  'recurringBills',
  'expectedIncome',
  'reservations',
] as const;
export type TableName = (typeof TABLES)[number];
export type Rec = { id: string } & Record<string, any>;
export type Tables = Record<TableName, Rec[]>;

const TYPE: Record<TxKind, string> = {
  exp: 'expense',
  inc: 'income',
  pay: 'debtPayment',
  col: 'debtCollection',
  lend: 'debtLent',
  borrow: 'debtBorrowed',
};
const KIND = Object.fromEntries(Object.entries(TYPE).map(([k, v]) => [v, k])) as Record<string, TxKind>;
export const TX_TYPES = Object.values(TYPE);
/** Drops undefined values so that equal records always serialise the same way. */
const clean = (r: Rec): Rec => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)) as Rec;

export function toTables(d: Data, period: readonly [string, string]): Tables {
  const items = (l: Item[], kind: 'expense' | 'income'): Rec[] =>
    l.flatMap((c, order) => [
      {
        id: c.id,
        kind,
        parentId: null,
        name: c.name,
        icon: c.icon,
        color: c.color,
        order,
        priority: c.p,
        hidden: c.hidden,
        archived: c.arch,
        system: !!c.sys,
        startsPeriod: !!c.sal,
      },
      ...c.subs.map((x, i) => ({ id: x.id, kind, parentId: c.id, name: x.name, order: i, archived: x.arch })),
    ]);
  return {
    settings: [
      {
        id: 'main',
        openingBalance: d.open,
        openingDate: d.openDate,
        nextPayday: d.payday,
        weekStart: d.weekStart,
        reminderDays: d.remind,
        digits: d.digits,
        theme: d.theme,
        notify: d.notify,
        lastBackup: d.lastBackup,
        currency: 'JOD',
        currentBudget: period[0],
      },
    ],
    transactions: d.txs.map((t) =>
      clean({
        id: t.id,
        type: TYPE[t.t],
        amount: t.a,
        date: t.date,
        note: t.note,
        createdAt: t.made,
        updatedAt: t.edited,
        categoryId: t.t === 'exp' ? t.cat : t.t === 'inc' ? t.src : undefined,
        subcategoryId: t.sub || undefined,
        debtId: t.debt,
        startsPeriod: t.cyc || undefined,
        billId: t.bill,
        billBefore: t.was,
        reservationId: t.rsv,
        reservationBefore: t.rsvWas,
      }),
    ),
    categories: [...items(d.cats, 'expense'), ...items(d.srcs, 'income')],
    budgets: d.open === null ? [] : [{ id: period[0], periodStart: period[0], periodEnd: period[1] }],
    budgetAllocations:
      d.open === null
        ? []
        : d.cats
            .filter((c) => c.base || c.lock)
            .map((c) => ({
              id: `${period[0]}:${c.id}`,
              budgetId: period[0],
              categoryId: c.id,
              plannedAmount: c.base ?? 0,
              reserved: !!c.lock,
            })),
    debts: d.debts.map((x) => ({
      id: x.id,
      direction: x.dir,
      person: x.who,
      origin: x.origin,
      originalAmount: x.orig,
      openedOn: x.made,
      dueDate: x.due,
      note: x.note,
    })),
    debtPayments: d.txs
      .filter((t) => t.t === 'pay' || t.t === 'col')
      .map((t) => ({ id: t.id, debtId: t.debt, transactionId: t.id, amount: t.a, date: t.date })),
    recurringBills: d.bills.map((b) => ({
      id: b.id,
      name: b.name,
      categoryId: 'bills',
      expectedAmount: b.a,
      nextDue: b.due,
      scheduledDue: b.base,
      anchorDay: b.day,
      frequency: b.freq,
      note: b.note,
    })),
    expectedIncome: d.expected.map((e) => ({ id: e.id, categoryId: e.src, amount: e.a, date: e.date })),
    reservations: d.rsv.map((r) => ({ id: r.id, name: r.name, amount: r.a, date: r.date })),
  };
}

export function fromTables(t: Tables): Data {
  const s = t.settings.find((x) => x.id === 'main')!;
  const byOrder = (a: Rec, b: Rec) => a.order - b.order;
  const current =
    t.budgets.find((b) => b.id === s.currentBudget) ?? [...t.budgets].sort((a, b) => a.periodStart.localeCompare(b.periodStart)).at(-1);
  const plan = new Map(t.budgetAllocations.filter((a) => a.budgetId === current?.id).map((a) => [a.categoryId, a]));
  const items = (kind: string): Item[] =>
    t.categories
      .filter((c) => c.kind === kind && !c.parentId)
      .sort(byOrder)
      .map((c): Item => ({
        id: c.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        hidden: !!c.hidden,
        arch: !!c.archived,
        p: c.priority,
        subs: t.categories
          .filter((x) => x.parentId === c.id)
          .sort(byOrder)
          .map((x): SubItem => ({ id: x.id, name: x.name, arch: !!x.archived })),
        ...(c.system ? { sys: true } : {}),
        ...(c.startsPeriod ? { sal: true } : {}),
        ...(kind === 'expense' ? { base: plan.get(c.id)?.plannedAmount ?? 0, lock: !!plan.get(c.id)?.reserved } : {}),
      }));
  return {
    open: s.openingBalance,
    openDate: s.openingDate,
    payday: s.nextPayday || '',
    weekStart: s.weekStart,
    remind: s.reminderDays,
    digits: s.digits,
    theme: s.theme,
    notify: !!s.notify,
    lastBackup: s.lastBackup || '',
    cats: items('expense'),
    srcs: items('income'),
    txs: t.transactions.map(
      (r): Tx =>
        clean({
          id: r.id,
          t: KIND[r.type]!,
          a: r.amount,
          date: r.date,
          note: r.note || '',
          made: r.createdAt || '',
          edited: r.updatedAt || '',
          cat: r.type === 'expense' ? r.categoryId : undefined,
          src: r.type === 'income' ? r.categoryId : undefined,
          sub: r.subcategoryId,
          debt: r.debtId,
          cyc: r.startsPeriod,
          bill: r.billId,
          was: r.billBefore,
          rsv: r.reservationId,
          rsvWas: r.reservationBefore,
        }) as unknown as Tx,
    ),
    debts: t.debts.map((r): Debt => ({
      id: r.id,
      dir: r.direction,
      who: r.person,
      origin: r.origin,
      orig: r.originalAmount,
      made: r.openedOn,
      due: r.dueDate || '',
      note: r.note || '',
    })),
    bills: t.recurringBills.map((r): Bill => ({
      id: r.id,
      name: r.name,
      a: r.expectedAmount,
      due: r.nextDue,
      base: r.scheduledDue,
      day: r.anchorDay,
      freq: r.frequency,
      note: r.note || '',
    })),
    expected: t.expectedIncome.map((r): Expected => ({ id: r.id, src: r.categoryId, a: r.amount, date: r.date })),
    rsv: t.reservations.map((r): Reservation => ({ id: r.id, name: r.name, a: r.amount, date: r.date || '' })),
  };
}

/** Picks the stored part out of the screen state. */
export function pickData(state: Record<string, any>): Data {
  const d: Record<string, any> = {};
  for (const k of DATA_KEYS) d[k] = state[k];
  return d as Data;
}
