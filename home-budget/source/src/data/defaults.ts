import type { Data, Item } from '../domain/types';

type Row = [id: string, name: string, icon: string, color: string, subs?: string[], extra?: Partial<Item>];
const make = (rows: Row[], extra: Partial<Item>): Item[] =>
  rows.map(([id, name, icon, color, subs = [], x], p) => ({
    id,
    name,
    icon,
    color,
    hidden: false,
    arch: false,
    p,
    subs: subs.map((q, m) => ({ id: `${id}-${m}`, name: q, arch: false })),
    ...extra,
    ...x,
  }));

/** Only the starting lists. The user can add, rename, hide, reorder, archive or delete items afterwards. */
export const defaultItems = (): { cats: Item[]; srcs: Item[] } => ({
  cats: make(
    [
      ['bills', 'الفواتير والالتزامات', 'receipt-text', 'orange', ['كهرباء', 'ماء', 'إنترنت', 'هاتف', 'إيجار'], { sys: true }],
      ['food', 'التموين', 'shopping-cart', 'emerald', ['خضار وفواكه', 'لحوم', 'بقالة']],
      ['fuel', 'الوقود', 'fuel', 'chart-4', ['بنزين', 'غاز المنزل']],
      ['clean', 'مواد التنظيف', 'spray-can', 'chart-2'],
      ['home', 'مصاريف المنزل', 'sofa', 'teal', ['أدوات', 'أثاث']],
      ['car', 'صيانة السيارة', 'car', 'chart-4', ['زيت وفلاتر', 'قطع']],
      ['fix', 'صيانة المنزل', 'wrench', 'orange'],
      ['wear', 'الملابس', 'shirt', 'teal'],
      ['self', 'المصاريف الشخصية', 'user', 'emerald'],
      ['emer', 'الطوارئ', 'triangle-alert', 'red'],
    ],
    { base: 0, lock: false },
  ),
  srcs: make(
    [
      ['salary', 'الراتب', 'banknote', 'emerald', [], { sal: true }],
      ['bonus', 'الحوافز', 'award', 'teal'],
      ['free', 'العمل الحر', 'laptop', 'chart-2'],
      ['friends', 'حوالات من الأصدقاء', 'users', 'chart-4'],
      ['other', 'إيرادات أخرى', 'circle-ellipsis', 'ink-muted'],
    ],
    {},
  ),
});

export const emptyData = (): Data => ({
  open: null,
  openDate: null,
  payday: '',
  weekStart: 6,
  remind: 3,
  digits: 'latn',
  theme: null,
  notify: false,
  lastBackup: '',
  ...defaultItems(),
  txs: [],
  debts: [],
  bills: [],
  expected: [],
  rsv: [],
});

let last = 0,
  n = 0;
/** Ids sort in creation order, and two devices or tabs never produce the same one. */
export function newId(prefix: string): string {
  const now = Math.max(Date.now(), last);
  n = now === last ? n + 1 : 0;
  last = now;
  return (
    prefix +
    now.toString(36).padStart(9, '0') +
    n.toString(36).padStart(3, '0') +
    Math.floor(Math.random() * 46656)
      .toString(36)
      .padStart(3, '0')
  );
}
