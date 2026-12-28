import fontkit from '@pdf-lib/fontkit';
import bidiFactory from 'bidi-js';
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import { addDays, dayNumber } from '../domain/dates';
import {
  calculateBalance,
  calculateNetCashFlow,
  calculateOutstandingDebts,
  calculateTotalExpenses,
  calculateTotalIncome,
  debtLeft,
  effect,
  inRange,
} from '../domain/finance';
import { plainMoney } from '../domain/money';
import type { Data, Day, Fils, Range } from '../domain/types';
import { debtStatus, itemName, newest, ORIGIN } from './labels';

const bidi = bidiFactory();
const hex = (h: string): RGB =>
  rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const INK = hex('#1d2723'),
  MUTED = hex('#4d5b55'),
  GREEN = hex('#0a6a4b'),
  RED = hex('#b0281f'),
  TEAL = hex('#086d75'),
  ORANGE = hex('#8a4700'),
  LINE = hex('#d3dbd7'),
  PALE = hex('#ebefed'),
  WHITE = rgb(1, 1, 1);
const W = 595.28,
  H = 841.89,
  M = 42,
  R = W - M;

/** Splits a line into runs in the order they are drawn from left to right. Arabic shaping happens per run in the font engine. */
export function visualRuns(input: string): string[] {
  const s = input.replace(/[\u064B-\u0652\u0640\u2066-\u2069\u200E\u200F]/g, '').replace(/[\r\n\t]+/g, ' ');
  if (!s) return [];
  const { levels } = bidi.getEmbeddingLevels(s, 'rtl');
  // dates and signed amounts always read from left to right
  for (const m of s.matchAll(/(?<![\d\u0600-\u06FF])-?\d(?:[\d.,:-]*\d)?/g)) levels.fill(2, m.index, m.index + m[0].length);
  const runs: { level: number; text: string }[] = [];
  for (let i = 0; i < s.length; i++) {
    const level = levels[i]!,
      last = runs.at(-1);
    const ch = level % 2 ? (bidi.getMirroredCharacter(s[i]!) ?? s[i]!) : s[i]!;
    if (last && last.level === level) last.text += ch;
    else runs.push({ level, text: ch });
  }
  // reverse nested levels, highest first (Unicode rule L2)
  for (let l = Math.max(...runs.map((r) => r.level)); l > 0; l--)
    for (let i = 0; i < runs.length; i++) {
      if (runs[i]!.level < l) continue;
      let j = i;
      while (j + 1 < runs.length && runs[j + 1]!.level >= l) j++;
      runs.splice(i, j - i + 1, ...runs.slice(i, j + 1).reverse());
      i = j;
    }
  return runs.map((r) => (r.level % 2 && !/[\u0600-\u06FF]/.test(r.text) ? [...r.text].reverse().join('') : r.text));
}

class Sheet {
  page!: PDFPage;
  y = 0;
  constructor(
    readonly doc: PDFDocument,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
  ) {
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage([W, H]);
    this.y = H - M;
  }
  need(h: number) {
    if (this.y - h < M + 18) this.newPage();
  }
  width(t: string, size: number, font = this.regular) {
    return visualRuns(t).reduce((s, r) => s + font.widthOfTextAtSize(r, size), 0);
  }
  /** Draws text ending at `right`; returns its width. */
  text(t: string, right: number, y: number, size = 10, color = INK, font = this.regular, max = Infinity): number {
    let s = t;
    if (this.width(s, size, font) > max) {
      while (s && this.width(s + '…', size, font) > max) s = s.slice(0, -1);
      s = s.trimEnd() + '…';
    }
    const w = this.width(s, size, font);
    let x = right - w;
    for (const r of visualRuns(s)) {
      this.page.drawText(r, { x, y, size, font, color });
      x += font.widthOfTextAtSize(r, size);
    }
    return w;
  }
  left(t: string, x: number, y: number, size = 10, color = INK, font = this.regular) {
    this.text(t, x + this.width(t, size, font), y, size, color, font);
  }
  title(t: string) {
    this.need(60);
    this.y -= 26;
    this.text(t, R, this.y, 13, GREEN, this.bold);
    this.y -= 10;
  }
  row(label: string, value: string, color = INK, strong = false) {
    this.need(22);
    this.y -= 18;
    const f = strong ? this.bold : this.regular;
    this.text(label, R, this.y, 10.5, INK, f);
    this.left(value, M, this.y, 10.5, color, this.bold);
    this.page.drawLine({ start: { x: M, y: this.y - 6 }, end: { x: R, y: this.y - 6 }, thickness: 0.5, color: LINE });
  }
  /** Columns are listed from right to left. Numbers go to the left edge of their column. */
  table(cols: { name: string; w: number; num?: boolean }[], rows: { t: string; color?: RGB }[][], empty: string) {
    if (!rows.length) {
      this.need(22);
      this.y -= 18;
      this.text(empty, R, this.y, 10, MUTED);
      return;
    }
    const unit = (R - M) / cols.reduce((s, c) => s + c.w, 0);
    const header = () => {
      this.y -= 24;
      this.page.drawRectangle({ x: M, y: this.y - 7, width: R - M, height: 22, color: GREEN });
      let x = R - 6;
      for (const c of cols) {
        this.text(c.name, x, this.y, 9.5, WHITE, this.bold);
        x -= c.w * unit;
      }
    };
    this.need(70);
    header();
    rows.forEach((r, i) => {
      if (this.y - 20 < M + 18) {
        this.newPage();
        header();
      }
      this.y -= 20;
      if (i % 2) this.page.drawRectangle({ x: M, y: this.y - 6, width: R - M, height: 20, color: PALE });
      let x = R - 6;
      r.forEach((c, k) => {
        this.text(c.t, x, this.y, 9.5, c.color ?? INK, this.regular, cols[k]!.w * unit - 10);
        x -= cols[k]!.w * unit;
      });
    });
    this.y -= 6;
  }
  bars(rows: { name: string; v: Fils; color: RGB }[]) {
    const max = Math.max(1, ...rows.map((r) => r.v)),
      full = R - M - 210;
    for (const r of rows) {
      this.need(24);
      this.y -= 20;
      this.text(r.name, R, this.y, 10, INK, this.regular, 120);
      const w = Math.max(1.5, (r.v / max) * full);
      this.page.drawRectangle({ x: R - 130 - w, y: this.y - 2, width: w, height: 11, color: r.color });
      this.left(plainMoney(r.v), M, this.y, 10, INK, this.bold);
    }
    this.y -= 4;
  }
  balanceLine(points: Fils[], from: string, to: string) {
    if (points.length < 2) return;
    this.need(130);
    this.y -= 112;
    const h = 90,
      y0 = this.y + 14,
      lo = Math.min(...points),
      hi = Math.max(...points),
      sp = hi - lo || 1;
    this.page.drawRectangle({ x: M, y: y0 - 4, width: R - M, height: h + 8, color: PALE });
    const at = (i: number) => ({ x: R - 8 - (i / (points.length - 1)) * (R - M - 16), y: y0 + ((points[i]! - lo) / sp) * h });
    for (let i = 1; i < points.length; i++) this.page.drawLine({ start: at(i - 1), end: at(i), thickness: 1.6, color: TEAL });
    this.text(from, R, this.y, 9, MUTED);
    this.left(to, M, this.y, 9, MUTED);
    this.text(
      `أعلى رصيد ${plainMoney(hi)}، وأدنى رصيد ${plainMoney(lo)}`,
      (M + R + this.width(`أعلى رصيد ${plainMoney(hi)}، وأدنى رصيد ${plainMoney(lo)}`, 9)) / 2,
      this.y,
      9,
      MUTED,
    );
  }
}

export interface PdfFonts {
  regular: ArrayBuffer | Uint8Array;
  bold: ArrayBuffer | Uint8Array;
}
export async function pdfBytes(
  d: Data,
  r: { kind: string; title: string; range: Range; today: Day },
  fonts: PdfFonts,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit as any);
  const s = new Sheet(doc, await doc.embedFont(fonts.regular), await doc.embedFont(fonts.bold)),
    [a, b] = r.range;
  const inc = calculateTotalIncome(d, r.range),
    exp = calculateTotalExpenses(d, r.range),
    net = calculateNetCashFlow(d, r.range);
  const txs = d.txs.filter((t) => inRange(t, r.range)).sort(newest);
  doc.setTitle(`${r.title} - Home Budget`);
  doc.setLanguage('ar');
  doc.setCreator('Home Budget');

  s.y -= 14;
  s.text(r.title, R, s.y, 20, INK, s.bold);
  s.left('Home Budget', M, s.y, 12, GREEN, s.bold);
  s.y -= 20;
  s.text(a === b ? `يوم ${a}` : `من ${a} إلى ${b}`, R, s.y, 11, MUTED);
  s.left('المبالغ بالدينار الأردني', M, s.y, 9.5, MUTED);
  s.y -= 12;
  s.page.drawLine({ start: { x: M, y: s.y }, end: { x: R, y: s.y }, thickness: 1.5, color: GREEN });

  if (r.kind !== 'debt') {
    s.title('الملخص المالي');
    s.row(
      d.openDate && a <= d.openDate ? 'الرصيد الافتتاحي' : 'الرصيد أول الفترة',
      plainMoney(d.openDate && a <= d.openDate ? (d.open ?? 0) : calculateBalance(d, addDays(a, -1))),
    );
    s.row('إجمالي الإيرادات', plainMoney(inc), GREEN);
    s.row('إجمالي المصروفات', plainMoney(exp), RED);
    s.row('الإيرادات ناقص المصروفات', plainMoney(inc - exp));
    s.row('حركة الذمم', plainMoney(net - inc + exp), TEAL);
    s.row('الرصيد آخر الفترة', plainMoney(calculateBalance(d, b)), INK, true);
    if (inc || exp) {
      s.title('الإيرادات مقابل المصروفات');
      s.bars([
        { name: 'إيرادات', v: inc, color: GREEN },
        { name: 'مصروفات', v: exp, color: RED },
      ]);
    }
    const cats = d.cats
      .map((c) => ({ name: c.name, v: calculateTotalExpenses(d, r.range, c.id), color: TEAL }))
      .filter((c) => c.v)
      .sort((x, y) => y.v - x.v);
    if (cats.length) {
      s.title('المصروفات حسب البند');
      s.bars(cats);
    }
    const srcs = d.srcs
      .map((c) => ({ name: c.name, v: txs.filter((t) => t.src === c.id).reduce((n, t) => n + t.a, 0), color: GREEN }))
      .filter((c) => c.v)
      .sort((x, y) => y.v - x.v);
    if (srcs.length) {
      s.title('الإيرادات حسب البند');
      s.bars(srcs);
    }
    const n = dayNumber(b) - dayNumber(a) + 1;
    if (n > 1 && txs.length) {
      s.title('حركة الرصيد');
      s.balanceLine(
        Array.from({ length: n }, (_, i) => calculateBalance(d, addDays(a, i))),
        a,
        b,
      );
    }
    s.title('العمليات');
    s.table(
      [
        { name: 'التاريخ', w: 16 },
        { name: 'البيان', w: 34 },
        { name: 'ملاحظة', w: 32 },
        { name: 'الأثر على الرصيد', w: 22 },
      ],
      txs.map((t) => [
        { t: t.date },
        { t: itemName(d, t) },
        { t: t.note },
        { t: plainMoney(effect(t)), color: t.t === 'inc' ? GREEN : t.t === 'exp' ? RED : TEAL },
      ]),
      'لا توجد عمليات في هذه الفترة.',
    );
  }
  s.need(120);
  s.title('الذمم');
  s.row('مستحق لك', plainMoney(calculateOutstandingDebts(d, 'due')), GREEN);
  s.row('مستحق عليك', plainMoney(calculateOutstandingDebts(d, 'owe')), ORANGE);
  s.y -= 6;
  s.table(
    [
      { name: 'الاسم', w: 26 },
      { name: 'النوع', w: 10 },
      { name: 'الأصل', w: 18 },
      { name: 'المبلغ الأصلي', w: 17 },
      { name: 'المتبقي', w: 17 },
      { name: 'الاستحقاق', w: 16 },
      { name: 'الحالة', w: 12 },
    ],
    d.debts.map((x) => [
      { t: x.who },
      { t: x.dir === 'owe' ? 'عليك' : 'لك' },
      { t: ORIGIN[x.origin] },
      { t: plainMoney(x.orig) },
      { t: plainMoney(debtLeft(d, x)) },
      { t: x.due || 'بلا موعد' },
      { t: debtStatus(d, x, r.today) },
    ]),
    'لا توجد ذمم مسجلة.',
  );
  if (r.kind === 'debt') {
    s.title('دفعات الذمم');
    s.table(
      [
        { name: 'التاريخ', w: 16 },
        { name: 'البيان', w: 40 },
        { name: 'ملاحظة', w: 26 },
        { name: 'المبلغ', w: 18 },
      ],
      d.txs
        .filter((t) => t.t === 'pay' || t.t === 'col')
        .sort(newest)
        .map((t) => [{ t: t.date }, { t: itemName(d, t) }, { t: t.note }, { t: plainMoney(t.a) }]),
      'لا توجد دفعات.',
    );
  }
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    s.page = p;
    s.text(`صفحة ${i + 1} من ${pages.length}`, R, 26, 9, MUTED);
    s.left(`أُنشئ في ${r.today}`, M, 26, 9, MUTED);
  });
  return doc.save();
}
