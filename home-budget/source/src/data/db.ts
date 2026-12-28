import Dexie from 'dexie';
import { financialMonth } from '../domain/finance';
import type { Data, Day } from '../domain/types';
import { fromTables, TABLES, toTables, type Rec, type TableName, type Tables } from './records';

export const DB_NAME = 'home-budget';
const SAFETY_NAME = 'home-budget-safety';

/** To change the structure later: add an entry with a higher number and an `upgrade`. Never edit a released entry. */
export interface Version {
  version: number;
  stores: Record<string, string>;
  upgrade?: (tx: any) => Promise<unknown>;
}
export const VERSIONS: Version[] = [
  {
    version: 1,
    stores: {
      settings: 'id',
      transactions: 'id, date, type, categoryId, debtId, billId',
      categories: 'id, kind, parentId',
      budgets: 'id',
      budgetAllocations: 'id, budgetId, categoryId',
      debts: 'id, direction, dueDate',
      debtPayments: 'id, debtId, transactionId',
      recurringBills: 'id, nextDue',
      expectedIncome: 'id, date',
      reservations: 'id',
      auditLog: '++seq, at, entityId',
      backupMetadata: '++seq, at',
    },
  },
];

export interface SafetyCopy {
  seq?: number;
  at: string;
  reason: string;
  schema: number;
  tables: Partial<Tables>;
}
const safetyDb = (): Dexie => {
  const d = new Dexie(SAFETY_NAME);
  d.version(1).stores({ copies: '++seq, at' });
  return d;
};
async function withSafety<T>(f: (d: Dexie) => Promise<T>): Promise<T> {
  const d = safetyDb();
  try {
    return await f(d);
  } finally {
    d.close();
  }
}

async function storedVersion(name: string): Promise<number> {
  if (!(await Dexie.exists(name))) return 0;
  const d = await new Dexie(name).open();
  const v = d.verno;
  d.close();
  return v;
}
const FINANCIAL: ReadonlySet<TableName> = new Set([
  'settings',
  'transactions',
  'debts',
  'recurringBills',
  'expectedIncome',
  'reservations',
]);

export class Store {
  private last = new Map<string, string>();
  private queue: Promise<unknown> = Promise.resolve();
  private constructor(
    readonly db: Dexie,
    readonly name: string,
  ) {}

  /** Opens the database. If its structure is older, a full copy is kept in a separate database before upgrading. */
  static async open(name = DB_NAME, versions = VERSIONS): Promise<Store> {
    const have = await storedVersion(name),
      want = Math.max(...versions.map((v) => v.version));
    if (have && have < want) {
      const old = await new Dexie(name).open();
      const tables: Record<string, Rec[]> = {};
      for (const t of old.tables) if ((TABLES as readonly string[]).includes(t.name)) tables[t.name] = await t.toArray();
      old.close();
      await withSafety((s) => s.table('copies').add({ at: new Date().toISOString(), reason: 'قبل تحديث التطبيق', schema: have, tables }));
    }
    const db = new Dexie(name);
    for (const v of versions) {
      const x = db.version(v.version).stores(v.stores);
      if (v.upgrade) x.upgrade(v.upgrade);
    }
    await db.open();
    return new Store(db, name);
  }

  private index(t: Tables) {
    this.last = new Map(TABLES.flatMap((n) => t[n].map((r): [string, string] => [`${n}/${r.id}`, JSON.stringify(r)])));
  }
  async readTables(): Promise<Tables> {
    return this.db.transaction(
      'r',
      TABLES.map((n) => this.db.table(n)),
      async () => {
        const out = {} as Tables;
        for (const n of TABLES) out[n] = await this.db.table(n).toArray();
        return out;
      },
    );
  }
  /** null when the app has not been started on this device yet. */
  async load(): Promise<Data | null> {
    const t = await this.readTables();
    if (!t.settings.length) return null;
    const d = fromTables(t);
    this.index(t);
    return d;
  }

  /** Writes only what changed. Everything one action touched is saved together, or nothing is. */
  save(d: Data, today: Day): Promise<boolean> {
    const next = toTables(d, financialMonth(d, today));
    const run = async (): Promise<boolean> => {
      const seen = new Set<string>(),
        put: [TableName, Rec][] = [],
        del: [TableName, string][] = [],
        audit: Rec[] = [],
        at = new Date().toISOString();
      for (const n of TABLES)
        for (const r of next[n]) {
          const k = `${n}/${r.id}`,
            was = this.last.get(k),
            j = JSON.stringify(r);
          seen.add(k);
          if (was === j) continue;
          put.push([n, r]);
          if (FINANCIAL.has(n))
            audit.push({
              entity: n,
              entityId: r.id,
              action: was ? 'update' : 'create',
              before: was ? JSON.parse(was) : null,
              after: r,
              at,
            } as unknown as Rec);
        }
      const period = next.budgets[0]?.id;
      for (const [k, was] of this.last) {
        if (seen.has(k)) continue;
        const i = k.indexOf('/'),
          n = k.slice(0, i) as TableName,
          id = k.slice(i + 1);
        // plans of earlier financial months stay as history
        if (period && n === 'budgets') continue;
        if (period && n === 'budgetAllocations' && !id.startsWith(period + ':')) continue;
        del.push([n, id]);
        if (FINANCIAL.has(n))
          audit.push({ entity: n, entityId: id, action: 'delete', before: JSON.parse(was), after: null, at } as unknown as Rec);
      }
      if (!put.length && !del.length) return false;
      await this.db.transaction('rw', this.db.tables, async () => {
        for (const [n, r] of put) await this.db.table(n).put(r);
        for (const [n, id] of del) await this.db.table(n).delete(id);
        if (audit.length) await this.db.table('auditLog').bulkAdd(audit);
      });
      for (const [n, r] of put) this.last.set(`${n}/${r.id}`, JSON.stringify(r));
      for (const [n, id] of del) this.last.delete(`${n}/${id}`);
      return true;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }
  idle(): Promise<unknown> {
    return this.queue;
  }

  /** Replaces everything in one transaction, after keeping a safety copy of what was there. */
  async replaceAll(t: Tables | null, reason: string): Promise<void> {
    await this.idle();
    await this.keepSafetyCopy(reason);
    await this.db.transaction('rw', this.db.tables, async () => {
      for (const n of TABLES) {
        await this.db.table(n).clear();
        if (t) await this.db.table(n).bulkAdd(t[n]);
      }
      await this.db
        .table('auditLog')
        .add({ entity: 'all', entityId: 'all', action: t ? 'restore' : 'wipe', before: null, after: null, at: new Date().toISOString() });
    });
    this.index(t ?? (Object.fromEntries(TABLES.map((n) => [n, []])) as unknown as Tables));
  }
  private async keepSafetyCopy(reason: string): Promise<void> {
    const tables = await this.readTables();
    if (tables.settings[0]?.openingBalance == null) return;
    await withSafety(async (s) => {
      const c = s.table('copies');
      await c.add({ at: new Date().toISOString(), reason, schema: this.db.verno, tables });
      const old = await c.orderBy('seq').primaryKeys();
      await c.bulkDelete(old.slice(0, -3));
    });
  }
  safetyCopies(): Promise<SafetyCopy[]> {
    return withSafety((s) => s.table('copies').orderBy('seq').reverse().toArray());
  }
  noteBackup(meta: { counts: Record<string, number>; checksum: string; at: string }): Promise<unknown> {
    return this.db.table('backupMetadata').add({ ...meta, schemaVersion: this.db.verno });
  }
  close() {
    this.db.close();
  }
}
