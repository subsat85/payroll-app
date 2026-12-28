/** Every amount in the app is an integer number of fils (1 JOD = 1000). Every business date is a YYYY-MM-DD string. */
export type Fils = number;
export type Day = string;
export type Range = readonly [Day, Day];

/** exp: مصروف, inc: إيراد, pay: سداد دين عليّ, col: تحصيل دين لي, lend: تسليف نقدي, borrow: استلام دين نقدي */
export type TxKind = 'exp' | 'inc' | 'pay' | 'col' | 'lend' | 'borrow';

export interface SubItem {
  id: string;
  name: string;
  arch: boolean;
}
export interface Item {
  id: string;
  name: string;
  icon: string;
  color: string;
  subs: SubItem[];
  hidden: boolean;
  arch: boolean;
  /** funding priority, independent of the display order */
  p: number;
  sys?: boolean;
  sal?: boolean;
  /** monthly plan and "reserve every month", expense items only */
  base?: Fils;
  lock?: boolean;
  /** text being typed in the plan field, never stored */
  raw?: string;
}
export interface Reservation {
  id: string;
  name: string;
  a: Fils;
  date: Day | '';
}
export interface Tx {
  id: string;
  t: TxKind;
  a: Fils;
  date: Day;
  note: string;
  made: string;
  edited: string;
  cat?: string;
  src?: string;
  sub?: string | null;
  debt?: string;
  /** income that starts a new financial month */
  cyc?: boolean;
  bill?: string;
  was?: { due: Day; base: Day };
  rsv?: string;
  rsvWas?: Reservation;
}
export interface Debt {
  id: string;
  dir: 'owe' | 'due';
  who: string;
  origin: 'cash' | 'credit' | 'prior';
  orig: Fils;
  made: Day;
  due: Day | '';
  note: string;
}
export interface Bill {
  id: string;
  name: string;
  a: Fils;
  due: Day;
  base: Day;
  day: number;
  freq: string;
  note: string;
}
export interface Expected {
  id: string;
  src: string;
  a: Fils;
  date: Day;
}

export interface Data {
  open: Fils | null;
  openDate: Day | null;
  payday: Day | '';
  weekStart: number;
  remind: number;
  digits: 'latn' | 'arab';
  theme: 'auto' | 'light' | 'dark' | null;
  notify: boolean;
  lastBackup: string;
  cats: Item[];
  srcs: Item[];
  txs: Tx[];
  debts: Debt[];
  bills: Bill[];
  expected: Expected[];
  rsv: Reservation[];
}
export const DATA_KEYS = [
  'open',
  'openDate',
  'payday',
  'weekStart',
  'remind',
  'digits',
  'theme',
  'notify',
  'lastBackup',
  'cats',
  'srcs',
  'txs',
  'debts',
  'bills',
  'expected',
  'rsv',
] as const;
