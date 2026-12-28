/**
 * Screen state and actions. Financial figures come only from src/domain/finance.ts,
 * and storage only from src/data. This file decides what each screen shows and what each button does.
 */
import { Component } from 'react';
import { emptyData, newId } from '../data/defaults';
import { ICONS, UI_ICONS } from '../data/icons';
import * as D from '../domain/dates';
import * as F from '../domain/finance';
import { parseMoney } from '../domain/money';
import { DATA_KEYS, type Data, type Day, type Range, type Tx } from '../domain/types';
import { pickData } from '../data/records';
import { Shell } from './Shell';

/** A checked copy, waiting for the user's confirmation. */
export interface Pending {
  at: string;
  txs: number;
  open: number;
  apply(): Promise<Data>;
}
export interface Services {
  save(d: Data): Promise<unknown>;
  reload(): Promise<Data | null>;
  makeBackup(): Promise<string>;
  inspectBackup(f: File): Promise<Pending>;
  safetyCopies(): Promise<{ at: string; reason: string; view: Pending }[]>;
  wipe(): Promise<void>;
  exportExcel(d: Data, r: Report): Promise<void>;
  exportPdf(d: Data, r: Report): Promise<void>;
  exportCalendar(d: Data): Promise<void>;
  askNotifications(): Promise<boolean>;
  persistStorage(): void;
  onChange(f: () => void): () => void;
}
export interface Report {
  kind: string;
  title: string;
  range: Range;
  today: Day;
}
export interface Props {
  today?: Day;
  data?: Data | null;
  services?: Services;
  standalone?: boolean;
  ios?: boolean;
  review?: boolean;
}

export class Controller extends Component<Props, any> {
  // timers, element references and drag state
  [extra: string]: any;
  constructor(p: Props) {
    super(p);
    this.state = this.init(p.data);
  }
  init(data?: Data | null): any {
    return {
      ...(data || emptyData()),
      setup: { amt: '', date: null, err: '' },
      editOpen: false,
      itm: null,
      mk: 'exp',
      mq: '',
      mo: false,
      showH: false,
      showA: false,
      spin: 0,
      tip: false,
      tab: null,
      per: 'month',
      from: '',
      to: '',
      why: false,
      chart: null,
      scrub: null,
      repOff: 0,
      saveErr: false,
      busy: '',
      pend: null,
      backupErr: '',
      safety: [],
      prompt: null,
      hideInst: false,
      q: '',
      ft: 'all',
      fc: 'all',
      fp: 'all',
      showF: false,
      dtab: 'owe',
      rep: 'month',
      sheet: null,
      f: {},
      toast: '',
      undo: null,
      confirm: false,
      wipe: false,
      newBill: null,
      newExp: null,
      newRsv: null,
    };
  }
  key(k) {
    return k === 'inc' ? 'srcs' : 'cats';
  }
  item(id) {
    return this.state.cats.find((c) => c.id === id) || this.state.srcs.find((c) => c.id === id);
  }
  usedCount(id) {
    const s = this.state;
    return s.txs.filter((t) => t.cat === id || t.src === id).length + s.expected.filter((e) => e.src === id).length;
  }
  setItem(kind, id, x) {
    const k = this.key(kind);
    this.setState({ [k]: this.state[k].map((c) => (c.id === id ? { ...c, ...x } : c)) });
  }
  look(c) {
    const l = this.lib()[c && c.icon] || this.lib().tag!;
    return { ic: l.d, st: 'color:var(--' + ((c && c.color) || 'ink-muted') + ')' };
  }
  norm(t) {
    return String(t)
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim()
      .toLowerCase();
  }
  hit(c, q) {
    return this.norm(c.name).includes(q) || c.subs.some((x) => !x.arch && this.norm(x.name).includes(q));
  }
  moveItem(kind, id, to) {
    const k = this.key(kind),
      all = this.state[k],
      act = all.filter((c) => !c.arch && !c.hidden),
      from = act.findIndex((c) => c.id === id);
    if (from < 0 || to < 0 || to >= act.length || to === from) return;
    const l: any[] = [...act];
    l.splice(to, 0, l.splice(from, 1)[0]);
    let n = 0;
    this.setState({ [k]: all.map((c) => (c.arch || c.hidden ? c : l[n++])) });
  }
  newId(k) {
    return newId(k);
  }
  openItem(kind, c, from, name?: any) {
    return () =>
      this.setState({
        itm: {
          kind,
          from,
          id: c ? c.id : null,
          name: c ? c.name : name || '',
          icon: c ? c.icon : 'tag',
          color: c ? c.color : 'emerald',
          subs: c ? c.subs : [],
          sal: !!(c && c.sal),
          showSubs: !!(c && c.subs.length),
          ns: '',
          iq: '',
          err: '',
          ask: false,
        },
      });
  }
  fit(k, v) {
    return () => this.setState({ itm: { ...this.state.itm, [k]: v, err: '' } });
  }
  addSub(m) {
    const n = m.ns.trim();
    if (!n) return m;
    if (m.subs.some((x) => this.norm(x.name) === this.norm(n)))
      return { ...m, ns: '', subs: m.subs.map((x) => (this.norm(x.name) === this.norm(n) ? { ...x, arch: false } : x)) };
    return { ...m, ns: '', subs: [...m.subs, { id: this.newId('s'), name: n, arch: false }] };
  }
  saveItem() {
    const s = this.state,
      m = this.addSub(s.itm),
      k = this.key(m.kind),
      name = m.name.trim(),
      bad = (err) => this.setState({ itm: { ...s.itm, err } });
    if (!name) return bad('اكتب اسم البند.');
    const same = s[k].find((c) => c.id !== m.id && this.norm(c.name) === this.norm(name));
    if (same)
      return bad(
        same.arch
          ? 'يوجد بند مؤرشف بهذا الاسم. أعد إظهاره من صفحة البنود.'
          : same.hidden
            ? 'يوجد بند مخفي بهذا الاسم. أظهره من صفحة البنود.'
            : 'يوجد بند بهذا الاسم.',
      );
    if (m.subs.some((x) => !x.name.trim())) return bad('اكتب اسم التصنيف الفرعي أو احذفه.');
    const x = {
      name,
      icon: m.icon,
      color: m.color,
      subs: m.subs.map((q) => ({ ...q, name: q.name.trim() })),
      ...(m.kind === 'inc' ? { sal: m.sal } : {}),
    };
    if (m.id) {
      this.setState({ [k]: s[k].map((c) => (c.id === m.id ? { ...c, ...x } : c)), itm: null });
      return this.say('حُفظ البند «' + name + '»');
    }
    const c = {
      id: this.newId('c'),
      ...x,
      hidden: false,
      arch: false,
      p: Math.max(-1, ...s[k].map((q) => q.p)) + 1,
      ...(m.kind === 'exp' ? { base: 0, lock: false } : {}),
    };
    this.setState({
      [k]: [...s[k], c],
      itm: null,
      ...(m.from === 'form' ? { f: { ...s.f, [m.kind === 'inc' ? 'src' : 'cat']: c.id, sub: null, iq: '', err: '' } } : {}),
    });
    this.say('أُضيف البند «' + name + '»');
  }
  removeItem() {
    const s = this.state,
      m = s.itm,
      k = this.key(m.kind),
      n = this.usedCount(m.id),
      old = s[k],
      undo = () => this.setState({ [k]: old, toast: '' });
    if (n) {
      this.setState({
        [k]: old.map((c) =>
          c.id === m.id ? { ...c, arch: true, hidden: false, ...(m.kind === 'exp' ? { base: 0, raw: undefined, lock: false } : {}) } : c,
        ),
        itm: null,
      });
      return this.say('أُرشف البند، وعملياته باقية في التقارير', undo);
    }
    if (!m.ask) return this.setState({ itm: { ...m, ask: true } });
    this.setState({ [k]: old.filter((c) => c.id !== m.id), itm: null });
    this.say('حُذف البند', undo);
  }
  /** Same signature as React's own, so tests can drive the class without a page. */
  componentDidMount() {
    this.day = this.today;
    // a new day changes the days left, so the limits are redrawn even if the app stayed open
    this.onDay = () => {
      if (this.today !== this.day) {
        this.day = this.today;
        this.setState({ tip: false });
      }
    };
    this.dayT = setInterval(this.onDay, 30000);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onDay);
      this.onPrompt = (e) => {
        e.preventDefault();
        this.setState({ prompt: e });
      };
      window.addEventListener('beforeinstallprompt', this.onPrompt);
    }
    const v = this.props.services;
    if (v) {
      this.off = v.onChange(() =>
        v.reload().then((d) => {
          if (d) {
            this.skip = true;
            this.setState(d);
          }
        }),
      );
      v.safetyCopies()
        .then((safety) => this.setState({ safety }))
        .catch(() => {});
    }
  }
  componentDidUpdate(_: Props, prev: any) {
    const v = this.props.services;
    if (!v || !prev || DATA_KEYS.every((k) => prev[k] === this.state[k])) return;
    if (this.skip) {
      this.skip = false;
      return;
    }
    if (this.state.open === null) return;
    this.persist();
  }
  persist() {
    this.props
      .services!.save(this.data)
      .then(() => {
        if (this.state.saveErr) this.setState({ saveErr: false });
      })
      .catch(() => this.setState({ saveErr: true }));
  }
  get data(): Data {
    const c = this.cache;
    if (!c || DATA_KEYS.some((k) => c[k] !== this.state[k])) this.cache = pickData(this.state);
    return this.cache;
  }
  lib() {
    return ICONS;
  }
  // ---------- dates and money
  get today(): Day {
    return this.props.today || D.todayInAmman();
  }
  stamp() {
    return new Date().toISOString();
  }
  when(iso) {
    const t = new Date(iso);
    if (!iso || isNaN(+t)) return '';
    return this.dig(
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t) +
        ' ' +
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Amman', hour: '2-digit', minute: '2-digit' }).format(t),
    );
  }
  setPayday(v) {
    const s = this.state;
    if (v && v <= this.today) return this.say('موعد الراتب القادم يكون بعد اليوم');
    const e = s.expected.filter((x) => this.isSal(x.src)).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (e && v) this.setState({ expected: s.expected.map((x) => (x === e ? { ...x, date: v } : x)), payday: '' });
    else this.setState({ payday: v });
    this.say(v ? 'عُدّل موعد الراتب وأُعيد حساب الحدود' : 'أُلغي الموعد، وعاد التقدير إلى شهر من البداية');
  }
  cycles() {
    return F.cycles(this.data, this.today);
  }
  cycleEnd() {
    return F.cycleEnd(this.data, this.today);
  }
  get month() {
    return this.mon(0);
  }
  mon(o) {
    return F.financialMonth(this.data, this.today, o);
  }
  next(date, freq, anchor) {
    return D.nextDue(date, freq, anchor);
  }
  occ(b, end) {
    return F.billOccurrences(b, end);
  }
  dn(s) {
    return D.dayNumber(s);
  }
  add(s, n) {
    return D.addDays(s, n);
  }
  dow(s) {
    return D.weekday(s);
  }
  dig(s) {
    return this.state.digits === 'arab'
      ? String(s)
          .replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'.charAt(+d))
          .replace(/,/g, '٬')
          .replace(/\./g, '٫')
      : String(s);
  }
  fmt(f, sign?: any) {
    const a = Math.abs(f),
      w = String(Math.floor(a / 1000)).replace(/\B(?=(\d{3})+$)/g, ','),
      r = String(a % 1000).padStart(3, '0');
    return '\u2066' + (f < 0 ? '−' : sign && f > 0 ? '+' : '') + this.dig(w + '.' + r) + '\u2069';
  }
  m(f, s?: any) {
    return this.fmt(f, s) + ' JOD';
  }
  dayName(s) {
    return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].at(this.dow(s));
  }
  date(s) {
    const p = s.split('-').map(Number);
    return (
      this.dig(p[2]) +
      ' ' +
      ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'].at(
        p[1] - 1,
      )
    );
  }
  days(n) {
    return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.dig(n) + ' أيام' : this.dig(n) + ' يوماً';
  }
  ops(n) {
    return n === 1 ? 'عملية واحدة' : n === 2 ? 'عمليتان' : n <= 10 ? this.dig(n) + ' عمليات' : this.dig(n) + ' عملية';
  }
  parse(s) {
    return parseMoney(s);
  }
  // ---------- figures, all from the financial layer
  effect(t) {
    return F.effect(t);
  }
  inR(t, r) {
    return F.inRange(t, r);
  }
  isExp(t) {
    return t.t === 'exp';
  }
  catOf(t) {
    return t.cat;
  }
  isSal(id) {
    return F.isSalary(this.data, id);
  }
  debtOf(t) {
    return this.state.debts.find((d) => d.id === t.debt);
  }
  debtLeft(x) {
    return F.debtLeft(this.data, x);
  }
  calculateBalance(upto?: Day) {
    return F.calculateBalance(this.data, upto);
  }
  calculateTotalIncome(r) {
    return F.calculateTotalIncome(this.data, r);
  }
  calculateTotalExpenses(r, item?: string) {
    return F.calculateTotalExpenses(this.data, r, item);
  }
  calculateNetCashFlow(r) {
    return F.calculateNetCashFlow(this.data, r);
  }
  calculateOutstandingDebts(dir) {
    return F.calculateOutstandingDebts(this.data, dir);
  }
  calculateBudgetFunding() {
    return F.calculateBudgetFunding(this.data, this.today);
  }
  calculateUpcomingBills(end) {
    return F.calculateUpcomingBills(this.data, end);
  }
  calculateAvailableBudget() {
    return F.calculateAvailableBudget(this.data, this.today);
  }
  calculateDailyAllowance() {
    return F.calculateDailyAllowance(this.data, this.today);
  }
  calculateWeeklyAllowance(d) {
    return F.calculateWeeklyAllowance(d);
  }
  weekRange() {
    return F.weekRange(this.data, this.today);
  }
  forecast() {
    return F.forecast(this.data, this.today);
  }
  /** Runs one export at a time and says plainly when it fails. */
  async run(id, name, f) {
    const v = this.props.services;
    if (!v || this.state.busy) return;
    this.setState({ busy: id });
    try {
      await f(v);
      this.say('جُهّز ' + name);
    } catch (e: any) {
      if (e?.name !== 'AbortError') this.say('تعذّر تجهيز ' + name + '. حاول مرة أخرى');
    }
    this.setState({ busy: '' });
  }
  async doBackup() {
    const v = this.props.services;
    if (!v || this.state.busy) return;
    this.setState({ busy: 'json' });
    try {
      const at = await v.makeBackup();
      this.setState({ lastBackup: at });
      this.say('جُهّزت النسخة الاحتياطية');
    } catch (e: any) {
      if (e?.name !== 'AbortError') this.say('تعذّر إنشاء النسخة. حاول مرة أخرى');
    }
    this.setState({ busy: '' });
  }
  async pickBackup(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    this.setState({ backupErr: '', pend: null });
    try {
      this.setState({ pend: await this.props.services!.inspectBackup(file) });
    } catch (x: any) {
      this.setState({ backupErr: x?.message || 'تعذّرت قراءة الملف.' });
    }
  }
  async applyBackup(src) {
    try {
      const d = await src.apply();
      this.skip = true;
      this.setState({ ...this.init(d), tab: 'home', safety: await this.props.services!.safetyCopies() });
      this.say('تمت الاستعادة. رصيدك ' + this.m(F.calculateBalance(d)));
    } catch {
      this.setState({ backupErr: 'لم تكتمل الاستعادة، وبقيت بياناتك الحالية كما هي.' });
    }
  }
  async wipeAll() {
    const s = this.state;
    try {
      if (this.props.services) await this.props.services.wipe();
      this.skip = true;
      this.setState({
        ...this.init(null),
        theme: s.theme,
        digits: s.digits,
        safety: this.props.services ? await this.props.services.safetyCopies() : [],
      });
    } catch {
      this.say('لم يكتمل المسح، وبقيت بياناتك كما هي');
    }
  }
  async toggleNotify() {
    if (this.state.notify) return this.setState({ notify: false });
    const ok = await this.props.services?.askNotifications();
    if (ok) this.setState({ notify: true });
    else this.say('لم يسمح الجهاز بالإشعارات. التنبيهات تبقى داخل التطبيق');
  }
  async install() {
    const p = this.state.prompt;
    if (!p) return;
    p.prompt();
    await p.userChoice;
    this.setState({ prompt: null });
  }
  // limits are always derived from the recorded operations; this redraws them and changes no financial record
  recalc() {
    const d = this.calculateDailyAllowance(),
      w = this.calculateWeeklyAllowance(d);
    clearTimeout(this.tipT);
    this.day = this.today;
    this.setState({ spin: this.state.spin + 1, tip: true });
    this.tipT = setTimeout(() => this.setState({ tip: false }), 1800);
    this.say('حد اليوم ' + this.fmt(d.daily) + '، وحد ' + this.days(w.n) + ' ' + this.fmt(w.limit));
  }
  // ---------- ui helpers
  say(t, undo?: any) {
    clearTimeout(this.tm);
    this.setState({ toast: t, undo: undo || null });
    this.tm = setTimeout(() => this.setState({ toast: '', undo: null }), 4500);
  }
  componentWillUnmount() {
    clearTimeout(this.tm);
    clearTimeout(this.tipT);
    clearInterval(this.dayT);
    if (this.off) this.off();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onDay);
      window.removeEventListener('beforeinstallprompt', this.onPrompt);
    }
  }
  set(k, v) {
    return () => this.setState({ [k]: v });
  }
  go(t) {
    return () => {
      this.setState({ tab: t, sheet: null, confirm: false });
      if (this.box) this.box.scrollTop = 0;
    };
  }
  open(t, x?: any) {
    return () => {
      const s = this.state,
        d0 = s.debts.find((d) => this.debtLeft(d) > 0);
      this.setState({
        sheet: 'form',
        confirm: false,
        f: {
          t,
          amt: '',
          cat: null,
          src: ((d1) => (d1 ? d1.id : null))(s.srcs.find((c) => c.sal && !c.arch && !c.hidden) || s.srcs.find((c) => !c.arch && !c.hidden)),
          sub: null,
          iq: '',
          all: false,
          date: this.today,
          note: '',
          showNote: false,
          who: '',
          dir: 'owe',
          origin: 'cash',
          due: '',
          debt: d0 ? d0.id : null,
          err: '',
          ...x,
        },
      });
    };
  }
  ff(k, v) {
    return () => this.setState({ f: { ...this.state.f, [k]: v, err: '' } });
  }
  fi(k) {
    return (e) => this.setState({ f: { ...this.state.f, [k]: e.target.value, err: '' } });
  }
  saveForm() {
    const s = this.state,
      f = s.f,
      a = this.parse(f.amt),
      bad = (x) => this.setState({ f: { ...f, err: x } });
    if (!a) return bad('اكتب مبلغاً صحيحاً، بحد أقصى ثلاث خانات بعد الفاصلة.');
    if (!f.date) return bad('اختر التاريخ.');
    if (f.t === 'exp' && !f.cat) return bad('اختر البند.');
    if (f.t === 'inc' && !f.src) return bad('اختر بند الإيراد.');
    if (f.date < s.openDate && !(f.t === 'debt' && f.origin !== 'cash'))
      return bad('التاريخ قبل بداية الرصيد الافتتاحي في ' + this.date(s.openDate) + '. الرصيد الافتتاحي يشمل ما قبله.');
    if (f.date > this.today) return bad('التاريخ في المستقبل. سجّله كفاتورة أو دخل متوقع.');
    if (f.t === 'debt' && !f.who.trim()) return bad('اكتب اسم الشخص أو الجهة.');
    if (f.t === 'debt' && f.due && f.due < f.date) return bad('موعد الاستحقاق قبل تاريخ الدين.');
    if (f.debtId) return this.saveDebtEdit(a, bad);
    const old = f.id && s.txs.find((t) => t.id === f.id),
      base = {
        id: f.id || newId('t'),
        date: f.date,
        a,
        note: f.note,
        made: old ? old.made : this.stamp(),
        edited: old ? this.stamp() : '',
      };
    let tx: any = null,
      debts = s.debts,
      bills = s.bills,
      msg = '';
    let expected = s.expected,
      rsv = s.rsv,
      payday = s.payday;
    if (f.t === 'exp') {
      const b = !old && s.bills.find((x) => x.id === f.bill);
      tx = {
        ...base,
        t: 'exp',
        cat: f.cat,
        sub: f.sub || null,
        bill: f.bill,
        rsv: f.rsv,
        ...(old && old.rsvWas ? { rsvWas: old.rsvWas } : {}),
        ...(!old && f.rsv ? { rsvWas: s.rsv.find((r) => r.id === f.rsv) } : {}),
        ...(old && old.was ? { was: old.was } : {}),
        ...(b ? { was: { due: b.due, base: b.base } } : {}),
      };
      msg = 'سُجّل مصروف ' + this.m(a);
      if (!old && f.rsv) rsv = rsv.filter((r) => r.id !== f.rsv);
      if (b) {
        const n = this.next(b.base, b.freq, b.day);
        bills = bills.map((x) => (x.id === b.id ? { ...x, due: n, base: n } : x));
      }
    }
    if (f.t === 'inc') {
      tx = { ...base, t: 'inc', src: f.src, sub: f.sub || null, cyc: this.isSal(f.src) && f.cyc !== false };
      msg = 'سُجّل إيراد ' + this.m(a);
      if (f.exp) expected = expected.filter((e) => e.id !== f.exp);
      if (tx.cyc && !old) {
        payday = '';
        if (!f.exp) {
          const near = expected
            .filter((e) => this.isSal(e.src) && this.dn(e.date) - this.dn(f.date) <= 20)
            .sort((x, y) => x.date.localeCompare(y.date))[0];
          if (near) {
            expected = expected.filter((e) => e !== near);
            msg += '، وأُغلق الراتب المتوقع';
          }
        }
      }
    }
    if (f.t === 'debt') {
      const id = newId('d');
      debts = [
        ...debts,
        {
          id,
          dir: f.dir,
          who: f.who.trim(),
          origin: f.dir === 'due' && f.origin === 'credit' ? 'cash' : f.origin,
          orig: a,
          made: f.date,
          due: f.due,
          note: f.note,
        },
      ];
      if (f.origin === 'cash' || (f.dir === 'due' && f.origin === 'credit'))
        tx = { ...base, t: f.dir === 'owe' ? 'borrow' : 'lend', debt: id };
      msg = 'سُجّلت الذمة في صفحة الذمم';
    }
    if (f.t === 'pay') {
      const d = s.debts.find((x) => x.id === f.debt);
      if (!d) return bad('اختر الذمة.');
      const left = this.debtLeft(d) + (old && old.debt === d.id ? old.a : 0);
      if (a > left) return bad('المبلغ أكبر من المتبقي وهو ' + this.m(left) + '.');
      tx = { ...base, t: d.dir === 'owe' ? 'pay' : 'col', debt: d.id };
      msg = (d.dir === 'owe' ? 'سُجّل سداد ' : 'سُجّل تحصيل ') + this.m(a);
    }
    const before = { txs: s.txs, debts: s.debts, bills: s.bills, expected: s.expected, rsv: s.rsv, payday: s.payday };
    this.setState({
      txs: tx ? (old ? s.txs.map((t) => (t.id === old.id ? tx : t)) : [...s.txs, tx]) : s.txs,
      debts,
      bills,
      expected,
      rsv,
      payday,
      sheet: null,
    });
    this.say(msg, () => this.setState({ ...before, toast: '' }));
  }
  editDebt(x) {
    return () =>
      this.setState({
        sheet: 'form',
        confirm: false,
        f: {
          t: 'debt',
          debtId: x.id,
          amt: (x.orig / 1000).toFixed(3),
          who: x.who,
          dir: x.dir,
          origin: x.origin,
          date: x.made,
          due: x.due,
          note: x.note,
          showNote: !!x.note,
          err: '',
        },
      });
  }
  /** The cash movement of the debt, if there was one, follows the debt itself. */
  saveDebtEdit(a, bad) {
    const s = this.state,
      f = s.f,
      x = s.debts.find((d) => d.id === f.debtId),
      paid = x.orig - this.debtLeft(x);
    if (a < paid) return bad('سُدّد من هذه الذمة ' + this.m(paid) + '، فلا يقل المبلغ عنه.');
    const first = s.txs
      .filter((t) => t.debt === x.id && (t.t === 'pay' || t.t === 'col'))
      .map((t) => t.date)
      .sort()[0];
    if (first && f.date > first) return bad('توجد دفعة قبل هذا التاريخ.');
    const before = { txs: s.txs, debts: s.debts };
    this.setState({
      debts: s.debts.map((d) => (d.id === x.id ? { ...d, who: f.who.trim(), orig: a, made: f.date, due: f.due, note: f.note } : d)),
      txs: s.txs.map((t) =>
        t.debt === x.id && (t.t === 'lend' || t.t === 'borrow') ? { ...t, a, date: f.date, note: f.note, edited: this.stamp() } : t,
      ),
      sheet: 'debt',
    });
    this.say('عُدّلت الذمة', () => this.setState({ ...before, toast: '' }));
  }
  delDebt(x) {
    return () => {
      if (!this.state.confirm) return this.setState({ confirm: true });
      const s = this.state,
        before = { txs: s.txs, debts: s.debts };
      this.setState({
        debts: s.debts.filter((d) => d.id !== x.id),
        txs: s.txs.filter((t) => t.debt !== x.id),
        sheet: null,
        confirm: false,
      });
      this.say('حُذفت الذمة ودفعاتها', () => this.setState({ ...before, toast: '' }));
    };
  }
  del(t) {
    return () => {
      if (!this.state.confirm) return this.setState({ confirm: true });
      const s = this.state,
        before = { txs: s.txs, bills: s.bills, debts: s.debts, rsv: s.rsv };
      this.setState({
        txs: s.txs.filter((x) => x.id !== t.id && !((t.t === 'lend' || t.t === 'borrow') && x.debt === t.debt)),
        bills: t.bill ? s.bills.map((b) => (b.id === t.bill && t.was ? { ...b, ...t.was } : b)) : s.bills,
        debts: t.t === 'lend' || t.t === 'borrow' ? s.debts.filter((d) => d.id !== t.debt) : s.debts,
        rsv: t.rsvWas ? [...s.rsv, t.rsvWas] : s.rsv,
        sheet: null,
        confirm: false,
      });
      this.say('حُذفت العملية وعاد الرصيد', () => this.setState({ ...before, toast: '' }));
    };
  }
  editTx(t) {
    const d = t.debt;
    return this.open(t.t === 'pay' || t.t === 'col' ? 'pay' : t.t, {
      id: t.id,
      amt: (t.a / 1000).toFixed(3),
      cat: t.cat || null,
      src: t.src || null,
      sub: t.sub || null,
      date: t.date,
      note: t.note,
      showNote: !!t.note,
      debt: d || null,
      bill: t.bill,
      rsv: t.rsv,
      cyc: t.cyc,
    });
  }
  icon(id) {
    return UI_ICONS[id];
  }
  row(t) {
    const s = this.state,
      c = this.item(t.cat || t.src),
      d = this.debtOf(t) || { who: '' },
      nm = c ? c.name + (t.sub ? '، ' + ((c.subs.find((x) => x.id === t.sub) || {}).name || '') : '') : 'بلا بند',
      lk = t.t === 'exp' || t.t === 'inc' ? this.look(c) : { ic: this.icon('debt'), st: 'color:var(--teal)' };
    const title = {
      exp: nm,
      inc: nm,
      pay: 'سداد إلى ' + d.who,
      col: 'تحصيل من ' + d.who,
      lend: 'سلفة إلى ' + d.who,
      borrow: 'استلام دين من ' + d.who,
    }[t.t];
    const plus = ['inc', 'col', 'borrow'].includes(t.t);
    return {
      id: t.id,
      title,
      sub: t.note || { exp: 'مصروف', inc: 'إيراد', pay: 'سداد دين', col: 'تحصيل دين', lend: 'دين لي', borrow: 'دين عليّ' }[t.t],
      amt: this.fmt(plus ? t.a : -t.a, true),
      cls: 'num amt ' + (t.t === 'inc' ? 'pos' : t.t === 'exp' ? 'neg' : 'deb'),
      ...lk,
      open: () => this.setState({ sheet: 'tx', txId: t.id, confirm: false }),
    };
  }
  groups(l) {
    const g: any = {};
    [...l].sort((a, b) => b.date.localeCompare(a.date) || (a.id < b.id ? 1 : -1)).forEach((t) => (g[t.date] = g[t.date] || []).push(t));
    return Object.keys(g)
      .sort()
      .reverse()
      .map((d) => ({ d, label: d === this.today ? 'اليوم' : this.dayName(d) + ' ' + this.date(d), rows: g[d].map((t) => this.row(t)) }));
  }
  range(p) {
    const T = this.today,
      s = this.state,
      r =
        p === 'today'
          ? [T, T]
          : p === 'week'
            ? [this.weekRange()[0], T]
            : p === 'prev'
              ? this.mon(-1)
              : p === 'year'
                ? [T.slice(0, 4) + '-01-01', T]
                : p === 'custom'
                  ? [s.from || T, s.to || T]
                  : [this.month[0], T],
      o = s.openDate || T;
    return [r[0] < o ? o : r[0], r[1] > T ? T : r[1]];
  }
  compare(r, q) {
    const e = this.calculateTotalExpenses(r),
      e0 = this.calculateTotalExpenses(q),
      i = this.calculateTotalIncome(r),
      i0 = this.calculateTotalIncome(q);
    const cs = this.state.cats
      .map((c) => {
        const a = this.calculateTotalExpenses(r, c.id),
          b = this.calculateTotalExpenses(q, c.id);
        return { name: c.name, a, b, d: a - b };
      })
      .filter((c) => c.a || c.b);
    const mx = Math.max(1, ...cs.map((c) => Math.max(c.a, c.b)));
    const up = [...cs]
        .sort((x, y) => y.d - x.d)
        .filter((c) => c.d > 0)
        .slice(0, 3),
      dn = [...cs]
        .sort((x, y) => x.d - y.d)
        .filter((c) => c.d < 0)
        .slice(0, 3);
    const pct = e0 ? Math.round(((e - e0) / e0) * 100) : null,
      w = (x) => ({ name: x.name, v: this.fmt(x.d, true) });
    const fx = e - this.calculateTotalExpenses(r, 'bills') - (e0 - this.calculateTotalExpenses(q, 'bills'));
    return {
      fx: this.fmt(fx, true),
      fxc: 'num amt ' + (fx > 0 ? 'neg' : 'pos'),
      e: this.fmt(e),
      e0: this.fmt(e0),
      d: this.fmt(e - e0, true),
      dcls: 'num ' + (e > e0 ? 'neg' : 'pos'),
      pct: pct === null ? 'لا توجد بيانات سابقة' : (pct > 0 ? 'زيادة ' : 'انخفاض ') + this.dig(Math.abs(pct)) + '%',
      i: this.fmt(i - i0, true),
      icls: 'num ' + (i < i0 ? 'neg' : 'pos'),
      b: this.fmt(this.calculateBalance(r[1]) - this.calculateBalance(q[1]), true),
      up: up.map(w),
      dn: dn.map(w),
      noUp: !up.length,
      noDn: !dn.length,
      cats: cs
        .sort((x, y) => y.a - x.a)
        .slice(0, 6)
        .map((c) => ({
          name: c.name,
          a: this.fmt(c.a),
          b: this.fmt(c.b),
          aw: 'width:' + (c.a / mx) * 100 + '%',
          bw: 'width:' + (c.b / mx) * 100 + '%',
        })),
    };
  }
  render() {
    return <Shell v={this.view()} />;
  }
  view(): any {
    const s = this.state,
      T = this.today,
      tab = s.open === null ? 'first' : s.tab || 'home',
      theme = s.theme || 'auto',
      f = s.f,
      sheet = s.sheet;
    const pill = (items, cur, fn) => items.map(([id, name]) => ({ id, name, on: cur === id, pick: fn(id) }));
    const d = this.calculateDailyAllowance(),
      w = this.calculateWeeklyAllowance(d),
      fc = this.forecast(),
      wr = this.weekRange();
    const r = this.range(s.per),
      exp = this.calculateTotalExpenses(r),
      inc = this.calculateTotalIncome(r),
      net = this.calculateNetCashFlow(r);
    const fu = this.calculateBudgetFunding(),
      mExp = this.calculateTotalExpenses([this.month[0], T]),
      alloc = fu.pool - fu.left,
      used = alloc ? Math.round((mExp / alloc) * 100) : 0;
    const byCat = s.cats
      .map((c) => ({ c, v: this.calculateTotalExpenses(r, c.id) }))
      .filter((x) => x.v)
      .sort((a, b) => b.v - a.v);
    const top = byCat.slice(0, 5),
      rest = byCat.slice(5).reduce((a, x) => a + x.v, 0),
      seg = [
        ...top.map((x) => ({ id: x.c.id, name: x.c.name, v: x.v })),
        ...(rest ? [{ id: 'rest', name: 'باقي التصنيفات', v: rest }] : []),
      ];
    const cc = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
    const segs = seg.map((x, i) => ({
      name: x.name,
      v: this.fmt(x.v),
      pct: this.dig(Math.round((x.v / exp) * 100)) + '%',
      on: s.chart === x.id,
      bar: 'flex:' + x.v + ' 1 0;background:' + cc.at(i) + ';opacity:' + (s.chart && s.chart !== x.id ? 0.35 : 1),
      dot: 'background:' + cc.at(i),
      pick: this.set('chart', s.chart === x.id ? null : x.id),
      det:
        x.id === 'rest'
          ? byCat
              .slice(5)
              .map((y) => y.c.name + ' ' + this.fmt(y.v))
              .join('، ')
          : s.txs
              .filter((t) => this.isExp(t) && this.inR(t, r) && this.catOf(t) === x.id)
              .map((t) => this.date(t.date) + ': ' + this.fmt(t.a))
              .join('، '),
    }));
    const len = this.dn(r[1]) - this.dn(r[0]) + 1,
      step = len <= 7 ? 1 : len <= 31 ? 7 : Math.ceil(len / 6),
      bk: any[] = [];
    for (let i = 0; i < len && len > 0; i += step) {
      const a = this.add(r[0], i),
        b = this.add(r[0], Math.min(len - 1, i + step - 1));
      bk.push({ a, b, i: this.calculateTotalIncome([a, b]), e: this.calculateTotalExpenses([a, b]) });
    }
    const bm = Math.max(1, ...bk.map((b) => Math.max(b.i, b.e)));
    const bars = bk.map((b) => ({
      name:
        step === 1
          ? this.dayName(b.a)
          : this.dig(+b.a.slice(8)) +
            (b.a === b.b ? '' : ' إلى ' + this.dig(+b.b.slice(8))) +
            (len > 31 ? ' / ' + this.dig(+b.b.slice(5, 7)) : ''),
      i: this.fmt(b.i),
      e: this.fmt(b.e),
      iw: 'width:' + (b.i / bm) * 100 + '%',
      ew: 'width:' + (b.e / bm) * 100 + '%',
    }));
    const line = (() => {
      const n = Math.max(1, len),
        pts = Array.from({ length: n }, (_, i) => {
          const x = this.add(r[0], i);
          return { x, v: this.calculateBalance(x) };
        }),
        lo = Math.min(...pts.map((q) => q.v)),
        hi = Math.max(...pts.map((q) => q.v)),
        sp = hi - lo || 1;
      const X = (i) => (n === 1 ? 300 : 600 - (i / (n - 1)) * 600),
        Y = (v) => 150 - ((v - lo) / sp) * 130;
      const k = s.scrub === null ? n - 1 : Math.min(n - 1, s.scrub),
        q = pts.at(k)!;
      const path = pts.map((q, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q.v).toFixed(1)).join(' ');
      return {
        path,
        area: path + ' L' + X(n - 1).toFixed(1) + ' 170 L' + X(0).toFixed(1) + ' 170 Z',
        max: n - 1,
        k,
        day: this.date(q.x),
        v: this.fmt(q.v),
        pin: 'inset-inline-start:' + (n === 1 ? 50 : (k / (n - 1)) * 100) + '%;top:' + (Y(q.v) / 170) * 100 + '%',
        a: this.date(r[0]),
        b: this.date(r[1]),
        hi: this.fmt(hi),
        lo: this.fmt(lo),
      };
    })();
    const pm = this.mon(-1),
      cyc = this.cycles(),
      cyE = this.cycleEnd(),
      el = Math.min(this.dn(T) - this.dn(this.month[0]), this.dn(pm[1]) - this.dn(pm[0])),
      cmpR = [this.month[0], this.add(this.month[0], el)],
      cmpQ = [pm[0], this.add(pm[0], el)],
      cmpOk = cyc.length > 1,
      cmp = this.compare(cmpR, cmpQ);
    const byP = [...s.cats].sort((a, b) => a.p - b.p),
      shown = byP.filter((c) => (!c.arch && !c.hidden) || c.base > 0 || this.calculateTotalExpenses([this.month[0], T], c.id) > 0),
      budget = shown.map((c, n) => {
        const sp = this.calculateTotalExpenses([this.month[0], T], c.id),
          al = fu.alloc[c.id]!,
          left = al - sp,
          pc = al ? Math.round((sp / al) * 100) : sp ? 999 : 0,
          put = (v) => this.setState({ cats: s.cats.map((x) => (x.id === c.id ? { ...x, base: Math.max(0, v), raw: undefined } : x)) });
        return {
          id: c.id,
          name: c.name + (c.arch ? ' (مؤرشف)' : c.hidden ? ' (مخفي)' : ''),
          ...this.look(c),
          subT: c.subs
            .map((x) => [x.name, s.txs.filter((t) => t.sub === x.id && this.inR(t, [this.month[0], T])).reduce((a, t) => a + t.a, 0)])
            .filter((x) => x[1])
            .map((x) => x[0] + ' ' + this.fmt(x[1]))
            .join('، '),
          lock: c.lock,
          sp: this.fmt(sp),
          al: c.base ? ' من ' + this.fmt(al) : '',
          raw: c.raw !== undefined ? c.raw : c.base ? (c.base / 1000).toFixed(3) : '',
          left: !c.base ? 'لم يُحدَّد مبلغ' : left < 0 ? 'تجاوز ' + this.fmt(-left) : 'باقي ' + this.fmt(left),
          lcls: c.base && left < 0 ? 'neg' : 'mut',
          pc,
          has: c.base > 0 || sp > 0,
          pct: al ? this.dig(pc) + '%' : '',
          short: al < c.base,
          shortT: 'مموّل ' + this.fmt(al) + ' من ' + this.fmt(c.base),
          bar:
            'width:' +
            (c.base ? Math.min(100, pc) : 0) +
            '%;background:' +
            (pc > 100 ? 'var(--red)' : pc >= 85 ? 'var(--org)' : 'var(--em)'),
          type: (e) => {
            const raw = e.target.value,
              v = raw.trim() ? this.parse(raw) : 0;
            this.setState({ cats: s.cats.map((x) => (x.id === c.id ? { ...x, raw, base: v === null ? x.base : v } : x)) });
          },
          up: () => put(c.base + 5000),
          down: () => put(c.base - 5000),
          notTop: n > 0,
          rank: this.dig(n + 1),
          rise: () => {
            const o = shown.at(n - 1);
            this.setState({ cats: s.cats.map((x) => (x.id === c.id ? { ...x, p: o.p } : x.id === o.id ? { ...x, p: c.p } : x)) });
          },
          tog:
            c.id === 'bills'
              ? this.go('bills')
              : () => this.setState({ cats: s.cats.map((x) => (x.id === c.id ? { ...x, lock: !x.lock } : x)) }),
          lockName: c.id === 'bills' ? 'فتح الفواتير' : c.lock ? 'محجوز كل شهر' : 'حجز كل شهر',
        };
      });
    const plan = s.cats.reduce((a, c) => a + c.base, 0);
    const bst = (b) => {
      const n = this.dn(b.due) - this.dn(T);
      return n < 0
        ? ['متأخرة ' + this.days(-n), 'bad']
        : n === 0
          ? ['تستحق اليوم', 'warn']
          : n <= s.remind
            ? ['بعد ' + this.days(n), 'warn']
            : [this.date(b.due), 'mut'];
    };
    const billRow = (b) => {
      const st = bst(b);
      return {
        name: b.name,
        a: this.fmt(b.a),
        st: st[0],
        cls: 'tag ' + st[1],
        sub: b.freq + (b.note ? '، ' + b.note : ''),
        pay: this.open('exp', { amt: (b.a / 1000).toFixed(3), cat: 'bills', note: b.name, showNote: true, bill: b.id }),
        post: () => {
          this.setState({ bills: s.bills.map((x) => (x.id === b.id ? { ...x, due: this.add(x.due, 7) } : x)) });
          this.say('أُجّلت الفاتورة 7 أيام', () => this.setState({ bills: s.bills, toast: '' }));
        },
        edit: () => {
          this.setState({
            newBill: {
              id: b.id,
              name: b.name,
              a: (b.a / 1000).toFixed(3),
              due: b.due,
              freq: b.freq.startsWith('كل ') && b.freq !== 'كل شهرين' ? 'مخصص' : b.freq,
              every: (/\d+/.exec(b.freq) || ['30'])[0],
              note: b.note || '',
            },
          });
          if (this.box) this.box.scrollTop = 0;
        },
        del: () => {
          this.setState({ bills: s.bills.filter((x) => x.id !== b.id) });
          this.say('حُذفت الفاتورة، وبقيت دفعاتها السابقة', () => this.setState({ bills: s.bills, toast: '' }));
        },
      };
    };
    const sb = [...s.bills].sort((a, b) => a.due.localeCompare(b.due)),
      open = sb,
      paid = s.txs.filter((t) => t.bill && this.inR(t, [this.month[0], T]));
    const alerts = [
      ...open.filter((b) => this.dn(b.due) - this.dn(T) <= s.remind).map((b) => ({ ...billRow(b), title: 'فاتورة ' + b.name })),
      ...s.debts
        .filter((x) => this.debtLeft(x) > 0 && x.due && this.dn(x.due) - this.dn(T) < 0)
        .map((x) => ({
          title: (x.dir === 'owe' ? 'دين عليك إلى ' : 'مستحق لك من ') + x.who,
          a: this.fmt(this.debtLeft(x)),
          st: 'متأخر ' + this.days(this.dn(T) - this.dn(x.due)),
          cls: 'tag bad',
          pay: this.open('pay', { debt: x.id }),
        })),
    ];
    const debtRow = (x) => {
      const left = this.debtLeft(x),
        n = x.due ? this.dn(x.due) - this.dn(T) : 999,
        st = left === 0 ? ['مسددة', 'ok'] : n < 0 ? ['متأخرة', 'bad'] : n <= 7 ? ['مستحقة قريباً', 'warn'] : ['نشطة', 'mut'];
      return {
        id: x.id,
        who: x.who,
        left: this.fmt(left),
        orig: this.fmt(x.orig),
        st: st[0],
        cls: 'tag ' + st[1],
        due: x.due ? 'الاستحقاق ' + this.date(x.due) : 'بلا تاريخ استحقاق',
        org: { cash: 'نقدي', credit: 'شراء بالدين', prior: 'سابقة للتطبيق' }[x.origin],
        bar: 'width:' + ((x.orig - left) / x.orig) * 100 + '%;background:var(--em)',
        act: x.dir === 'owe' ? 'تسجيل دفعة' : 'تسجيل تحصيل',
        can: left > 0,
        pay: this.open('pay', { debt: x.id }),
        open: () => this.setState({ sheet: 'debt', debtId: x.id, confirm: false }),
      };
    };
    let list = s.txs;
    const fr = s.fp === 'all' ? null : this.range(s.fp);
    if (fr) list = list.filter((t) => this.inR(t, fr));
    if (s.ft !== 'all') list = list.filter((t) => (s.ft === 'debt' ? ['pay', 'col', 'lend', 'borrow'].includes(t.t) : t.t === s.ft));
    if (s.fc !== 'all') list = list.filter((t) => t.cat === s.fc || t.src === s.fc);
    if (s.q.trim())
      list = list.filter((t) => {
        const x = this.row(t);
        return (x.title + ' ' + x.sub + ' ' + (t.a / 1000).toFixed(3)).includes(s.q.trim());
      });
    const cur = s.txs.find((t) => t.id === s.txId),
      cd = s.debts.find((x) => x.id === s.debtId),
      fd = s.debts.find((x) => x.id === f.debt),
      pv = this.parse(f.amt);
    const off = s.repOff,
      cy = this.cycles(),
      yr = String(+T.slice(0, 4) - off),
      ci = Math.max(0, cy.length - 1 - off),
      first0 = s.openDate || T;
    const rp0 = {
        day: [this.add(T, -off), this.add(T, -off)],
        week: [this.add(wr[0], -7 * off), off ? this.add(wr[1], -7 * off) : T],
        month: [cy[ci], off ? this.add(cy[ci + 1] || T, -1) : T],
        year: [yr + '-01-01', off ? yr + '-12-31' : T],
      }[s.rep] || [this.month[0], T],
      rp = [rp0[0] < first0 ? first0 : rp0[0], rp0[1]];
    const canPrev = s.rep === 'month' ? ci > 0 : rp0[0] > first0;
    const rin = this.calculateTotalIncome(rp),
      rex = this.calculateTotalExpenses(rp),
      rnet = this.calculateNetCashFlow(rp);
    const fin = rnet - rin + rex;
    const repName = {
        day: 'التقرير اليومي',
        week: 'التقرير الأسبوعي',
        month: 'التقرير الشهري',
        year: 'التقرير السنوي',
        debt: 'تقرير الذمم',
        cat: 'التقرير حسب البند',
      }[s.rep],
      report: Report = { kind: s.rep, title: repName, range: rp as any, today: T };
    const titles = {
      home: 'الرئيسية',
      ops: 'العمليات',
      budget: 'الميزانية',
      debts: 'الذمم',
      more: 'المزيد',
      bills: 'الفواتير',
      reports: 'التقارير',
      cats: 'البنود والتصنيفات',
      settings: 'الإعدادات',
      backup: 'النسخ الاحتياطي',
      first: 'أهلاً بك',
    };
    const sub = ['bills', 'reports', 'cats', 'settings', 'backup'].includes(tab);
    const is: any = {};
    Object.keys(titles).forEach((k) => (is[k] = tab === k));
    const nb = s.newBill,
      ne = s.newExp,
      nbx = (k) => (e) => this.setState({ newBill: { ...nb, [k]: e.target.value } }),
      nex = (k) => (e) => this.setState({ newExp: { ...ne, [k]: e.target.value } }),
      su = s.setup,
      sux = (k) => (e) => this.setState({ setup: { ...su, [k]: e.target.value, err: '' } });
    const startWith = (v) => {
      const d = su.date || T,
        bad = (x) => this.setState({ setup: { ...su, err: x } });
      if (v === null) return bad('اكتب رصيداً صحيحاً، بحد أقصى ثلاث خانات بعد الفاصلة.');
      if (d > T) return bad('تاريخ البداية لا يكون في المستقبل.');
      const first = s.txs.map((t) => t.date).sort()[0];
      if (first && d > first) return bad('توجد عمليات قبل هذا التاريخ. اختر ' + this.date(first) + ' أو قبله.');
      if (s.open === null) this.props.services?.persistStorage();
      this.setState({ open: v, openDate: d, editOpen: false, ...(s.open === null ? { tab: 'home' } : {}) });
      this.say(s.open === null ? 'بدأ التطبيق برصيد ' + this.m(v) : 'عُدّل الرصيد الافتتاحي');
    };
    const nm = this.mon(1),
      nextBills =
        s.bills.reduce((a, b) => a + b.a * (this.occ(b, nm[1]) - this.occ(b, this.month[1])), 0) +
        s.debts.filter((x) => x.dir === 'owe' && x.due && x.due >= nm[0] && x.due <= nm[1]).reduce((a, x) => a + this.debtLeft(x), 0);
    const cEnd = this.month[1],
      hot = (x) => x.map(([n, v]) => ({ n, v: this.fmt(v) })),
      undated = s.debts.filter((x) => x.dir === 'owe' && (!x.due || x.due > cEnd)).reduce((a, x) => a + this.debtLeft(x), 0),
      expSum = s.expected.reduce((a, e) => a + e.a, 0),
      lockd = s.cats
        .filter((c) => c.lock)
        .map((c) => [c.name, Math.max(0, fu.alloc[c.id]! - this.calculateTotalExpenses(this.month, c.id))]);
    const parts = [
      [
        'فواتير غير مدفوعة',
        d.bills,
        s.bills
          .filter((x) => x.due <= cEnd)
          .map((x) => {
            const k = this.occ(x, cEnd);
            return [x.name + (k > 1 ? ' × ' + this.dig(k) : ''), x.a * k];
          }),
      ],
      [
        'ديون عليك مستحقة',
        d.debts,
        s.debts.filter((x) => x.dir === 'owe' && x.due && x.due <= cEnd && this.debtLeft(x) > 0).map((x) => [x.who, this.debtLeft(x)]),
      ],
      ['مبالغ حجزتها', d.held, [...s.rsv.map((r) => [r.name, r.a]), ...lockd.filter((x) => x[1])]],
    ].map(([n, v, l]) => ({ n, v: this.fmt(-v), rows: hot(l) }));
    return {
      is,
      sub,
      notFirst: tab !== 'first',
      title: titles[tab],
      themeCls: 'hb app t-' + theme,
      boxRef: (e) => {
        this.box = e;
      },
      stop: (e) => e.stopPropagation(),
      todayText: this.dayName(T) + ' ' + this.date(T) + ' ' + this.dig(T.slice(0, 4)) + (this.props.review ? '، نسخة مراجعة' : ''),
      back: this.go('more'),
      nav: [
        ['home', 'الرئيسية', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
        ['ops', 'العمليات', 'M4 7h13l-3-3M20 17H7l3 3'],
        ['budget', 'الميزانية', 'M12 3a9 9 0 109 9h-9zM16 3.500a9 9 0 014.500 4.500H16z'],
        ['debts', 'الذمم', 'M8 11a3 3 0 100-6 3 3 0 000 6zM2 19a6 6 0 0112 0M16 11a3 3 0 100-6M18 19a6 6 0 00-3-5'],
        ['more', 'المزيد', 'M4 7h16M4 12h16M4 17h16'],
      ].map(([id, name, ic]) => ({ name, ic, on: tab === id || (id === 'more' && sub), pick: this.go(id) })),
      add: this.open('exp'),
      addInc: this.open('inc'),
      addDebt: this.open('debt', { dir: s.dtab }),
      arc:
        'background:conic-gradient(' +
        (d.avail < 0 || d.today < 0 ? 'var(--red)' : 'var(--em)') +
        ' ' +
        (d.avail < 0 ? 100 : Math.min(100, d.daily ? (d.spent / d.daily) * 100 : d.spent ? 100 : 0)).toFixed(1) +
        '%,transparent 0)',
      bigSt: 'font-size:' + (Math.abs(d.today) >= 1e7 ? 28 : Math.abs(d.today) >= 1e6 ? 34 : 42) + 'px',
      bigCls: 'big num' + (d.today < 0 || d.avail < 0 ? ' neg' : ''),
      over: d.today < 0,
      okDay: d.today >= 0 && d.avail >= 0,
      short: d.avail < 0,
      shortV: this.fmt(-d.avail),
      heroCls: 'hero',
      heroT: d.today < 0 ? 'تجاوزت حد اليوم بمقدار' : 'باقي لك اليوم',
      heroV: this.fmt(Math.abs(d.today)),
      daily: this.fmt(d.daily),
      spentT: this.fmt(d.spent),
      nextD: this.fmt(d.next),
      weekL: this.fmt(w.limit),
      weekV: this.fmt(w.v),
      weekC: 'num' + (w.v < 0 ? ' neg' : ''),
      weekN: this.days(w.n),
      monthV: this.fmt(d.avail),
      monthC: 'num' + (d.avail < 0 ? ' neg' : ''),
      monthN: this.days(d.left),
      resv: this.fmt(-(d.bills + d.debts + d.held)),
      parts,
      why: s.why,
      openWhy: this.set('why', true),
      closeWhy: this.set('why', false),
      startV: this.fmt(d.start),
      todayV: this.fmt(d.today),
      todayC: 'num' + (d.today < 0 ? ' neg' : ''),
      recalc: () => this.recalc(),
      spinSt: 'transform:rotate(' + s.spin * 360 + 'deg)',
      tip: s.tip,
      payV: cyE.next,
      setPay: (e) => this.setPayday(e.target.value),
      hasPay: !!s.payday,
      clrPay: () => this.setPayday(''),
      undT: 'لديك ' + this.m(undated) + ' ديون بلا موعد أو بعد هذه الدورة. لا تُخصم هنا، ويمكن حجز مبلغ لها من الميزانية.',
      hasUnd: undated > 0,
      expT: 'دخل متوقع بقيمة ' + this.m(expSum) + ' لا يدخل في الحساب حتى يصلك.',
      hasExpT: expSum > 0,
      dayBar: 'width:' + Math.min(100, d.daily ? (d.spent / d.daily) * 100 : d.spent ? 100 : 0) + '%',
      alerts,
      hasAlerts: alerts.length > 0,
      alertN: this.dig(alerts.length),
      toBills: this.go('bills'),
      toDebts: this.go('debts'),
      toBudget: this.go('budget'),
      toRep: this.go('reports'),
      toOps: this.go('ops'),
      bal: this.fmt(d.bal),
      due: this.fmt(this.calculateOutstandingDebts('due')),
      owe: this.fmt(this.calculateOutstandingDebts('owe')),
      obl: this.fmt(d.bills + d.debts),
      pers: pill(
        [
          ['today', 'اليوم'],
          ['week', 'الأسبوع'],
          ['month', 'الشهر المالي'],
          ['prev', 'السابق'],
          ['custom', 'فترة أخرى'],
        ],
        s.per,
        (id) => () => this.setState({ per: id, chart: null, scrub: null }),
      ),
      isCustom: s.per === 'custom',
      from: s.from,
      to: s.to,
      setFrom: (e) => this.setState({ from: e.target.value, scrub: null }),
      setTo: (e) => this.setState({ to: e.target.value, scrub: null }),
      inc: this.fmt(inc),
      exp: this.fmt(exp),
      net: this.fmt(net, true),
      netCls: 'num ' + (net < 0 ? 'neg' : 'pos'),
      dSp: this.fmt(this.calculateTotalExpenses([T, T])),
      wSp: this.fmt(this.calculateTotalExpenses([wr[0], T])),
      mSp: this.fmt(mExp),
      used: alloc ? this.dig(used) + '%' : 'لم تُحدَّد',
      hasTx: s.txs.length > 0,
      noTx: !s.txs.length,
      isZero: !s.txs.length && d.bal === 0,
      cmpOk,
      noCmp: !cmpOk,
      cmpN: this.dig(el + 1),
      elapsed: this.date(cmpR[0]) + ' إلى ' + this.date(cmpR[1]),
      fcReady: fc.ready,
      noFc: !fc.ready,
      hasExpd: s.expected.length > 0,
      usedBar: 'width:' + Math.min(100, used) + '%;background:' + (used > 100 ? 'var(--red)' : 'var(--em)'),
      fcV: this.fmt(fc.end),
      fcE: this.fmt(fc.exp),
      fcA: this.fmt(fc.avg),
      expN: s.expected
        .filter((e) => e.date <= this.month[1])
        .map((e) => (this.item(e.src) || { name: 'إيراد' }).name + ' ' + this.fmt(e.a))
        .join('، '),
      segs,
      noSeg: !segs.length,
      hasSeg: segs.length > 0,
      segDet: (segs.find((x) => x.on) || {}).det || '',
      hasDet: segs.some((x) => x.on),
      bars,
      line,
      setScrub: (e) => this.setState({ scrub: +e.target.value }),
      cmp,
      hasUse: budget.some((x) => x.has),
      noUse: !budget.some((x) => x.pct),
      topUse: budget
        .filter((x) => x.pct)
        .sort((a, b) => b.pc - a.pc)
        .slice(0, 4),
      q: s.q,
      setQ: (e) => this.setState({ q: e.target.value }),
      showF: s.showF,
      togF: this.set('showF', !s.showF),
      fCount: [s.fc, s.fp].filter((x) => x !== 'all').length
        ? 'التصفية (' + this.dig([s.fc, s.fp].filter((x) => x !== 'all').length) + ')'
        : 'التصفية',
      fts: pill(
        [
          ['all', 'الكل'],
          ['exp', 'مصروف'],
          ['inc', 'إيراد'],
          ['debt', 'ذمم'],
        ],
        s.ft,
        (id) => this.set('ft', id),
      ),
      fcs: pill(
        [
          ['all', 'كل البنود'],
          ...[...s.cats, ...s.srcs]
            .filter((c) => (!c.arch && !c.hidden) || s.txs.some((t) => t.cat === c.id || t.src === c.id))
            .map((c) => [c.id, c.name]),
        ],
        s.fc,
        (id) => this.set('fc', id),
      ),
      fps: pill(
        [
          ['all', 'كل التواريخ'],
          ['today', 'اليوم'],
          ['week', 'الأسبوع'],
          ['month', 'الشهر المالي'],
          ['prev', 'السابق'],
        ],
        s.fp,
        (id) => this.set('fp', id),
      ),
      groups: this.groups(list),
      empty: !list.length && s.txs.length > 0,
      some: s.txs.length > 0,
      count: this.dig(list.length),
      clear: () => this.setState({ q: '', ft: 'all', fc: 'all', fp: 'all' }),
      budget,
      pool: this.fmt(fu.pool),
      plan: this.fmt(plan),
      un: this.fmt(plan > fu.pool ? plan - fu.pool : fu.left),
      unT: plan > fu.pool ? 'ينقص لتمويل الخطة' : 'غير موزّع',
      unCls: 'num ' + (plan > fu.pool ? 'neg' : ''),
      exps: [...s.expected]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => ({
          name: (this.item(e.src) || { name: 'إيراد' }).name,
          a: this.fmt(e.a),
          d: this.date(e.date),
          got: this.open('inc', { amt: (e.a / 1000).toFixed(3), src: e.src, exp: e.id }),
          del: () => {
            this.setState({ expected: s.expected.filter((x) => x.id !== e.id) });
            this.say('حُذف الدخل المتوقع', () => this.setState({ expected: s.expected, toast: '' }));
          },
        })),
      noExps: !s.expected.length,
      ne: ne || {},
      hasNe: !!ne,
      noNe: !ne,
      openNe: this.set('newExp', { src: (s.srcs.find((c) => c.sal && !c.arch) || s.srcs.find((c) => !c.arch) || {}).id, a: '', date: '' }),
      closeNe: this.set('newExp', null),
      neA: nex('a'),
      neD: nex('date'),
      neS: pill(
        s.srcs.filter((c) => !c.arch && !c.hidden).map((c) => [c.id, c.name]),
        (ne || {}).src,
        (id) => () => this.setState({ newExp: { ...ne, src: id } }),
      ),
      rsvs: s.rsv.map((r) => ({
        name: r.name,
        a: this.fmt(r.a),
        d: r.date ? 'موعده ' + this.date(r.date) : 'حتى تصرفه أو تلغيه',
        use: this.open('exp', { amt: (r.a / 1000).toFixed(3), note: r.name, showNote: true, rsv: r.id }),
        del: () => {
          this.setState({ rsv: s.rsv.filter((x) => x.id !== r.id) });
          this.say('أُلغي الحجز وعاد المبلغ للمتاح', () => this.setState({ rsv: s.rsv, toast: '' }));
        },
      })),
      noRsv: !s.rsv.length,
      nr: s.newRsv || {},
      hasNr: !!s.newRsv,
      noNr: !s.newRsv,
      openNr: this.set('newRsv', { name: '', a: '', date: '' }),
      closeNr: this.set('newRsv', null),
      nrN: (e) => this.setState({ newRsv: { ...s.newRsv, name: e.target.value } }),
      nrA: (e) => this.setState({ newRsv: { ...s.newRsv, a: e.target.value } }),
      nrD: (e) => this.setState({ newRsv: { ...s.newRsv, date: e.target.value } }),
      saveNr: () => {
        const q = s.newRsv,
          a = this.parse(q.a);
        if (!q.name.trim() || !a) return this.say('اكتب سبب الحجز ومبلغاً صحيحاً');
        this.setState({ rsv: [...s.rsv, { id: newId('r'), name: q.name.trim(), a, date: q.date }], newRsv: null });
        this.say('حُجز المبلغ من المتاح للصرف، ورصيدك لم يتغيّر');
      },
      saveNe: () => {
        const a = this.parse(ne.a);
        if (!a || !ne.date) return this.say('اكتب مبلغاً وتاريخاً صحيحين');
        this.setState({ expected: [...s.expected, { id: newId('e'), src: ne.src, a, date: ne.date }], newExp: null });
        this.say('سُجّل كدخل متوقع، ولم يدخل في رصيدك');
      },
      dt: pill(
        [
          ['owe', 'عليّ'],
          ['due', 'لي'],
        ],
        s.dtab,
        (id) => this.set('dtab', id),
      ),
      noDebts: !s.debts.some((x) => x.dir === s.dtab),
      debtRows: s.debts.filter((x) => x.dir === s.dtab).map(debtRow),
      dTot: this.fmt(this.calculateOutstandingDebts(s.dtab)),
      dTotT: s.dtab === 'owe' ? 'إجمالي المستحق عليّ' : 'إجمالي المستحق لي',
      menu: [
        ['bills', 'الفواتير', 'المستحق والمتكرر', 'bills'],
        ['reports', 'التقارير', 'يومي حتى سنوي، ومقارنات', 'rep'],
        ['cats', 'البنود والتصنيفات', 'بنود الإيرادات والمصروفات', 'clean'],
        ['settings', 'الإعدادات', 'الرصيد الافتتاحي والمظهر والتنبيهات', 'fix'],
        ['backup', 'النسخ الاحتياطي والاستعادة', 'ملف JSON كامل', 'archive'],
      ].map(([id, name, x, ic]) => ({ name, x, ic: this.icon(ic), pick: this.go(id) })),
      first: this.go('first'),
      su: { amt: su.amt, date: su.date || T, err: su.err },
      hasSe: !!su.err,
      suAmt: sux('amt'),
      suDate: sux('date'),
      suRead: su.amt ? (this.parse(su.amt) === null ? 'رقم غير مفهوم' : this.m(this.parse(su.amt))) : 'اكتب بالأرقام العربية أو الإنجليزية',
      begin: () => startWith(this.parse(su.amt)),
      zero: () => startWith(0),
      openV: this.fmt(s.open || 0),
      openD: s.openDate ? this.date(s.openDate) + ' ' + this.dig(s.openDate.slice(0, 4)) : '',
      editOpen: s.editOpen,
      noEditOpen: !s.editOpen,
      startEdit: () => this.setState({ editOpen: true, setup: { amt: ((s.open || 0) / 1000).toFixed(3), date: s.openDate, err: '' } }),
      stopEdit: this.set('editOpen', false),
      mRange: this.date(this.month[0]) + ' إلى ' + this.date(this.month[1]),
      endNote: {
        exp: 'النهاية قبل يوم من موعد الراتب الذي سجّلته.',
        est: 'النهاية تقدير، شهر من البداية. حدّد موعد الراتب القادم ليصبح أدق.',
        late: 'لم يُسجَّل راتب جديد بعد، فنوزّع المتاح على 7 أيام احتياطاً.',
      }[cyE.why],
      startNote: cyc.length > 1 ? 'بدأ يوم تسجيل آخر راتب.' : 'بدأ مع الرصيد الافتتاحي، ويتجدد عند تسجيل أول راتب.',
      wipeT: s.wipe ? 'تأكيد المسح النهائي' : 'مسح كل البيانات والبدء من جديد',
      wipeQ: s.wipe,
      doWipe: () => (s.wipe ? this.wipeAll() : this.setState({ wipe: true })),
      noWipe: this.set('wipe', false),
      openBills: open.map(billRow),
      noBills: !s.bills.length,
      hasBills: s.bills.length > 0,
      hasPaid: paid.length > 0,
      paidBills: paid.map((t) => ({
        name: t.note || 'فاتورة',
        d: this.date(t.date),
        a: this.fmt(t.a),
        open: () => this.setState({ sheet: 'tx', txId: t.id, confirm: false }),
      })),
      billT: this.fmt(d.bills),
      nb: nb || {},
      hasNb: !!nb,
      noNb: !nb,
      openNb: this.set('newBill', { name: '', a: '', due: T, freq: 'شهري', note: '' }),
      nbT: nb && nb.id ? 'تعديل الفاتورة' : 'فاتورة جديدة',
      nbNote: nbx('note'),
      closeNb: this.set('newBill', null),
      nbName: nbx('name'),
      nbA: nbx('a'),
      nbDue: nbx('due'),
      nbF: pill(
        ['أسبوعي', 'شهري', 'كل شهرين', 'ربع سنوي', 'سنوي', 'مخصص'].map((x) => [x, x]),
        (nb || {}).freq,
        (id) => () => this.setState({ newBill: { ...nb, freq: id } }),
      ),
      isEvery: (nb || {}).freq === 'مخصص',
      every: (nb || {}).every || '',
      nbE: nbx('every'),
      saveNb: () => {
        const a = this.parse(nb.a);
        if (!nb.name.trim() || !a || !nb.due) return this.say('اكتب اسم الفاتورة وقيمة وتاريخاً صحيحين');
        const rec = {
          id: nb.id || newId('b'),
          name: nb.name.trim(),
          a,
          due: nb.due,
          base: nb.due,
          day: Number(nb.due.slice(8)),
          freq: nb.freq === 'مخصص' ? 'كل ' + Number(this.parse(nb.every || '30') || 30000) / 1000 + ' يوماً' : nb.freq,
          note: nb.note || '',
        };
        this.setState({ bills: nb.id ? s.bills.map((x) => (x.id === nb.id ? rec : x)) : [...s.bills, rec], newBill: null });
        this.say(nb.id ? 'عُدّلت الفاتورة' : 'أُضيفت الفاتورة للتذكير، ولم تُسجَّل كمصروف');
      },
      reps: pill(
        [
          ['day', 'يومي'],
          ['week', 'أسبوعي'],
          ['month', 'شهري'],
          ['year', 'سنوي'],
          ['debt', 'الذمم'],
          ['cat', 'حسب التصنيف'],
        ],
        s.rep,
        (id) => () => this.setState({ rep: id, repOff: 0 }),
      ),
      repPrev: () => canPrev && this.setState({ repOff: off + 1 }),
      repNext: () => this.setState({ repOff: Math.max(0, off - 1) }),
      noPrev: !canPrev,
      noNext: !off,
      repNow: !off,
      repNav: ['day', 'week', 'month', 'year'].includes(s.rep),
      repCash: ['day', 'week', 'month', 'year'].includes(s.rep),
      repMonth: s.rep === 'month' && !off,
      repDebt: s.rep === 'debt',
      repCat: s.rep === 'cat',
      repP: rp[0] === rp[1] ? this.date(rp[0]) : this.date(rp[0]) + ' إلى ' + this.date(rp[1]),
      rin: this.fmt(rin),
      rex: this.fmt(rex),
      rop: this.fmt(rin - rex, true),
      rfin: this.fmt(fin, true),
      rnet: this.fmt(rnet, true),
      rst: this.fmt(rp[0] === s.openDate ? s.open : this.calculateBalance(this.add(rp[0], -1))),
      ren: this.fmt(this.calculateBalance(rp[1])),
      rstT: rp[0] === s.openDate ? 'الرصيد الافتتاحي' : 'الرصيد أول الفترة',
      nextBills: this.fmt(nextBills),
      allDebts: s.debts.map(debtRow),
      noAll: !s.debts.length,
      repCats: budget.filter((x) => x.has),
      repInc: s.srcs
        .map((c) => ({
          ...this.look(c),
          name: c.name,
          n: s.txs.filter((t) => t.src === c.id && this.inR(t, [this.month[0], T])).reduce((a, t) => a + t.a, 0),
        }))
        .filter((x) => x.n)
        .sort((a, b) => b.n - a.n)
        .map((x) => ({ ...x, v: this.fmt(x.n) })),
      noRepInc: !s.txs.some((t) => t.t === 'inc' && this.inR(t, [this.month[0], T])),
      noRepCats: !budget.some((x) => x.has),
      pdf: () => this.run('pdf', 'ملف PDF', (x) => x.exportPdf(this.data, report)),
      xls: () => this.run('xls', 'ملف Excel', (x) => x.exportExcel(this.data, report)),
      ics: () => (s.bills.length ? this.run('ics', 'ملف التقويم', (x) => x.exportCalendar(this.data)) : this.say('أضف فاتورة أولاً')),
      pdfT: s.busy === 'pdf' ? 'جارٍ التجهيز' : 'PDF',
      xlsT: s.busy === 'xls' ? 'جارٍ التجهيز' : 'Excel',
      ...(() => {
        const k = this.key(s.mk),
          all = s[k],
          q = this.norm(s.mq),
          v = (c) => ({
            ...this.look(c),
            id: c.id,
            name: c.name,
            meta: s.mo
              ? ''
              : [
                  c.subs.filter((x) => !x.arch).length ? this.dig(c.subs.filter((x) => !x.arch).length) + ' فرعي' : '',
                  this.usedCount(c.id) ? this.ops(this.usedCount(c.id)) : 'لم يُستخدم',
                  c.sal ? 'يبدأ الشهر المالي' : '',
                ]
                  .filter(Boolean)
                  .join('، '),
            edit: this.openItem(s.mk, c, 'manage'),
            hide: () => {
              this.setItem(s.mk, c.id, { hidden: true });
              this.say('أُخفي «' + c.name + '» من شاشة الإدخال', () => {
                this.setItem(s.mk, c.id, { hidden: false });
                this.setState({ toast: '' });
              });
            },
            show: () => this.setItem(s.mk, c.id, { hidden: false, arch: false }),
            hideL: 'إخفاء ' + c.name,
            moveL: 'اسحب لترتيب ' + c.name,
          }),
          act = all.filter((c) => !c.arch && !c.hidden),
          hid = all.filter((c) => c.hidden && !c.arch && (!q || this.hit(c, q))),
          arc = all.filter((c) => c.arch && (!q || this.hit(c, q))),
          rows = act.filter((c) => s.mo || !q || this.hit(c, q));
        return {
          mks: pill(
            [
              ['exp', 'المصروفات'],
              ['inc', 'الإيرادات'],
            ],
            s.mk,
            (id) => () => this.setState({ mk: id, mq: '', mo: false }),
          ),
          mq: s.mq,
          setMq: (e) => this.setState({ mq: e.target.value }),
          mo: s.mo,
          noMo: !s.mo,
          togMo: () => this.setState({ mo: !s.mo, mq: '' }),
          moT: s.mo ? 'تم' : 'ترتيب',
          manySearch: !s.mo && all.length > 8,
          addItem: this.openItem(s.mk, null, 'manage', s.mq),
          mRows: rows.map((c, n) => ({
            ...v(c),
            up: () => this.moveItem(s.mk, c.id, n - 1),
            down: () => this.moveItem(s.mk, c.id, n + 1),
            first: n === 0,
            last: n === rows.length - 1,
            grab: (e) => {
              this.drag = c.id;
              if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
            },
            keys: (e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                this.moveItem(s.mk, c.id, n + (e.key === 'ArrowUp' ? -1 : 1));
              }
            },
          })),
          noRows: !rows.length && !hid.length && !arc.length,
          dragBox: (e) => {
            this.dbox = e;
          },
          dragMove: (e) => {
            if (!this.drag || !this.dbox) return;
            const r = [...this.dbox.querySelectorAll('[data-row]')],
              y = e.clientY,
              t = r.findIndex((x) => {
                const b = x.getBoundingClientRect();
                return y >= b.top && y < b.bottom;
              });
            if (t >= 0) this.moveItem(s.mk, this.drag, t);
          },
          dragEnd: () => {
            this.drag = null;
          },
          hasH: hid.length > 0,
          hRows: hid.map(v),
          hT: 'المخفية (' + this.dig(hid.length) + ')',
          showH: s.showH || !!q,
          togH: this.set('showH', !s.showH),
          hasA: arc.length > 0,
          aRows: arc.map(v),
          aT: 'المؤرشفة (' + this.dig(arc.length) + ')',
          showA: s.showA || !!q,
          togA: this.set('showA', !s.showA),
        };
      })(),
      ...(() => {
        const m = s.itm;
        if (!m) return { hasItm: false, M: {}, icons: [], swatches: [], mSubs: [] };
        const n = m.id ? this.usedCount(m.id) : 0,
          q = this.norm(m.iq),
          o = m.id && this.item(m.id),
          inp = (k) => (e) => this.setState({ itm: { ...this.state.itm, [k]: e.target.value, err: '' } }),
          L = this.lib();
        const cols = [
          ['emerald', 'زمردي'],
          ['teal', 'تركواز'],
          ['chart-2', 'تركواز فاتح'],
          ['chart-4', 'أزرق رمادي'],
          ['orange', 'برتقالي'],
          ['red', 'أحمر'],
          ['ink-muted', 'رمادي'],
        ];
        return {
          hasItm: true,
          M: { name: m.name, ns: m.ns, iq: m.iq, err: m.err },
          mT: (m.id ? 'تعديل بند ' : 'بند جديد في ') + (m.kind === 'inc' ? (m.id ? 'إيراد' : 'الإيرادات') : m.id ? 'مصروف' : 'المصروفات'),
          mErr: !!m.err,
          mLook: this.look(m),
          mName: m.name.trim() || 'اسم البند',
          setMName: inp('name'),
          setNs: inp('ns'),
          setIq: inp('iq'),
          mClose: this.set('itm', null),
          mSave: () => this.saveItem(),
          mSaveT: m.id ? 'حفظ التعديل' : 'حفظ البند',
          swatches: cols.map(([id, name]) => ({
            name,
            on: m.color === id,
            st: 'background:var(--' + id + ')',
            pick: this.fit('color', id),
          })),
          colName: (cols.find((c) => c[0] === m.color) || ['', ''])[1],
          icons: Object.keys(L)
            .filter((i) => !q || this.norm(L[i]!.k).includes(q) || i.includes(q))
            .map((i) => ({ id: i, d: L[i]!.d, l: L[i]!.k.split(' ')[0], on: m.icon === i, pick: this.fit('icon', i) })),
          noIcons: !!q && !Object.keys(L).some((i) => this.norm(L[i]!.k).includes(q) || i.includes(q)),
          showSubs: m.showSubs,
          noSubs: !m.showSubs,
          openSubs: this.fit('showSubs', true),
          addSub: () => this.setState({ itm: this.addSub(this.state.itm) }),
          mSubs: m.subs.map((x) => {
            const u = s.txs.some((t) => t.sub === x.id);
            return {
              name: x.name,
              ren: (e) =>
                this.setState({ itm: { ...m, subs: m.subs.map((y) => (y.id === x.id ? { ...y, name: e.target.value } : y)), err: '' } }),
              delT: x.arch ? 'إظهار' : u ? 'أرشفة' : 'حذف',
              cls: x.arch ? 'link' : 'link del',
              del: () =>
                this.setState({
                  itm: {
                    ...m,
                    subs: x.arch
                      ? m.subs.map((y) => (y.id === x.id ? { ...y, arch: false } : y))
                      : u
                        ? m.subs.map((y) => (y.id === x.id ? { ...y, arch: true } : y))
                        : m.subs.filter((y) => y.id !== x.id),
                  },
                }),
            };
          }),
          mInc: m.kind === 'inc',
          mSal: m.sal,
          togSal: this.fit('sal', !m.sal),
          canDel: !!m.id && !(o && (o.sys || o.arch)),
          isSys: !!(o && o.sys),
          delI: () => this.removeItem(),
          delIT: n ? 'أرشفة البند' : m.ask ? 'تأكيد الحذف' : 'حذف البند',
          delNote: n
            ? 'مرتبط بعمليات سابقة (' + this.dig(n) + ')، فلا يُحذف. الأرشفة تخفيه وتبقي تقاريره كما هي.'
            : 'لم يُستخدم في أي عملية، ويمكن حذفه نهائياً.',
        };
      })(),
      ths: pill(
        [
          ['auto', 'تلقائي'],
          ['light', 'فاتح'],
          ['dark', 'داكن'],
        ],
        theme,
        (id) => this.set('theme', id),
      ),
      dgs: pill(
        [
          ['latn', '123'],
          ['arab', '١٢٣'],
        ],
        s.digits,
        (id) => this.set('digits', id),
      ),
      wks: pill(
        [
          [6, 'السبت'],
          [0, 'الأحد'],
          [1, 'الاثنين'],
        ],
        s.weekStart,
        (id) => this.set('weekStart', id),
      ),
      rms: pill(
        [
          [1, 'يوم'],
          [3, '3 أيام'],
          [7, 'أسبوع'],
        ],
        s.remind,
        (id) => this.set('remind', id),
      ),
      nT: this.dig(s.txs.length),
      nO: this.fmt(s.open || 0),
      nE: this.dig(s.expected.length),
      nC: this.dig(s.cats.length + s.srcs.length),
      nD: this.dig(s.debts.length),
      nP: this.dig(s.txs.filter((t) => t.t === 'pay' || t.t === 'col').length),
      nB: this.dig(s.bills.length),
      doBackup: () => this.doBackup(),
      backT: s.busy === 'json' ? 'جارٍ التجهيز' : 'إنشاء نسخة احتياطية كاملة',
      lastB: s.lastBackup ? 'آخر نسخة: ' + this.when(s.lastBackup) : 'لم تُنشأ أي نسخة بعد.',
      pickBackup: (e) => this.pickBackup(e),
      rs: !!s.pend,
      rN: s.pend ? this.dig(s.pend.txs) : '',
      rAt: s.pend ? this.when(s.pend.at) : '',
      rO: s.pend ? this.fmt(s.pend.open) : '',
      rWarn: s.open !== null,
      cancelR: this.set('pend', null),
      doRestore: () => this.applyBackup(s.pend),
      hasBErr: !!s.backupErr,
      bErr: s.backupErr,
      safety: s.safety.map((c) => ({ name: c.reason, d: this.when(c.at), use: () => this.setState({ pend: c.view }) })),
      hasSafety: s.safety.length > 0,
      notify: s.notify,
      togNotify: () => this.toggleNotify(),
      canInstall: !!s.prompt,
      install: () => this.install(),
      standalone: !!this.props.standalone,
      notStandalone: !this.props.standalone,
      ios: !!this.props.ios,
      notIos: !this.props.ios,
      saveErr: s.saveErr,
      retry: () => this.persist(),
      oldBackup:
        s.open !== null && s.txs.length > 0 && (!s.lastBackup || Date.now() - +new Date(s.lastBackup) > 30 * 864e5) && s.txs.length >= 20,
      toBackup: this.go('backup'),
      sheet: !!sheet,
      isForm: sheet === 'form',
      isTx: sheet === 'tx' && !!cur,
      isDebt: sheet === 'debt' && !!cd,
      close: () => this.setState({ sheet: null, confirm: false }),
      hasTabs: !f.id && !f.bill && !f.rsv && !f.debtId,
      newDebt: !f.debtId,
      isSal: f.t === 'inc' && this.isSal(f.src),
      cyc: f.cyc !== false,
      togCyc: this.ff('cyc', f.cyc === false),
      ftabs:
        f.id || f.bill || f.rsv
          ? []
          : pill(
              [
                ['exp', 'مصروف'],
                ['inc', 'إيراد'],
                ['debt', 'دين جديد'],
                ['pay', 'سداد أو تحصيل'],
              ],
              f.t,
              (id) => () => this.setState({ f: { ...f, t: id, err: '' } }),
            ),
      formT: f.debtId ? 'تعديل الذمة' : f.id ? 'تعديل العملية' : f.bill ? 'دفع فاتورة' : f.rsv ? 'صرف مبلغ محجوز' : 'عملية جديدة',
      F: { amt: f.amt || '', note: f.note || '', date: f.date || '', who: f.who || '', due: f.due || '', err: f.err || '' },
      hasErr: !!f.err,
      setAmt: this.fi('amt'),
      setNote: this.fi('note'),
      setDate: this.fi('date'),
      setWho: this.fi('who'),
      setDue: this.fi('due'),
      read: f.amt ? (pv === null ? 'رقم غير مفهوم' : this.m(pv)) : 'اكتب بالأرقام العربية أو الإنجليزية',
      fExp: f.t === 'exp',
      fInc: f.t === 'inc',
      fDebt: f.t === 'debt',
      fPay: f.t === 'pay',
      aft: pv
        ? this.fmt(
            d.bal +
              ((ot) => (ot ? -this.effect(ot) : 0))(
                f.debtId
                  ? s.txs.find((t) => t.debt === f.debtId && (t.t === 'lend' || t.t === 'borrow'))
                  : f.id && s.txs.find((t) => t.id === f.id),
              ) +
              (f.t === 'exp'
                ? -pv
                : f.t === 'inc'
                  ? pv
                  : f.t === 'pay'
                    ? fd && fd.dir === 'due'
                      ? pv
                      : -pv
                    : f.origin === 'cash'
                      ? f.dir === 'owe'
                        ? pv
                        : -pv
                      : 0),
          )
        : this.fmt(d.bal),
      noDebtSel: f.t === 'pay' && !s.debts.some((x) => this.debtLeft(x) > 0 || x.id === f.debt),
      ...(() => {
        const kind = f.t === 'inc' ? 'inc' : 'exp',
          cur = kind === 'inc' ? f.src : f.cat,
          all = s[this.key(kind)],
          q = this.norm(f.iq || ''),
          act = all.filter((c) => (!c.arch && !c.hidden) || c.id === cur),
          many = act.length > 15;
        let l = q ? act.filter((c) => this.hit(c, q)) : act;
        if (many && !q && !f.all) {
          l = act.slice(0, 11);
          const c = act.find((x) => x.id === cur);
          if (c && !l.includes(c)) l = [...l.slice(0, 10), c];
        }
        const sel = this.item(cur),
          subs = sel ? sel.subs.filter((x) => !x.arch || x.id === f.sub) : [];
        return {
          isGrid: f.t === 'exp' || f.t === 'inc',
          gT: kind === 'inc' ? 'بند الإيراد' : 'البند',
          fcats: l.map((c) => ({
            ...this.look(c),
            name: c.name,
            on: cur === c.id,
            pick: () => this.setState({ f: { ...this.state.f, [kind === 'inc' ? 'src' : 'cat']: c.id, sub: null, err: '' } }),
          })),
          gSearch: act.length > 12,
          iq: f.iq || '',
          setIqF: this.fi('iq'),
          noHit: !!q && !l.length,
          noHitT: 'لا يوجد بند باسم «' + (f.iq || '') + '»',
          addT: q && !l.length ? 'إضافة «' + f.iq.trim() + '»' : 'إضافة بند',
          newItem: this.openItem(kind, null, 'form', q && !l.length ? f.iq.trim() : ''),
          moreB: many && !q && !f.all,
          moreT: 'عرض كل البنود (' + this.dig(act.length) + ')',
          showAll: this.ff('all', true),
          hasSubs: subs.length > 0,
          fsubs: subs.map((x) => ({ name: x.name, on: f.sub === x.id, pick: this.ff('sub', f.sub === x.id ? null : x.id) })),
        };
      })(),
      toCol: this.ff('t', 'pay'),
      dts: [
        ['اليوم', T],
        ['أمس', this.add(T, -1)],
      ].map(([name, v]) => ({ name, on: f.date === v, pick: this.ff('date', v) })),
      showNote: !!f.showNote,
      noNote: !f.showNote,
      openNote: this.ff('showNote', true),
      dirs: pill(
        [
          ['owe', 'عليّ لشخص أو جهة'],
          ['due', 'لي عند شخص أو جهة'],
        ],
        f.dir,
        (id) => () => this.setState({ f: { ...f, dir: id, origin: id === 'due' && f.origin === 'credit' ? 'cash' : f.origin } }),
      ),
      orgs: pill(
        f.dir === 'due'
          ? [
              ['cash', 'سلّفته نقداً'],
              ['prior', 'دين سابق للتطبيق'],
            ]
          : [
              ['cash', 'استلمت نقداً'],
              ['credit', 'شراء بالدين'],
              ['prior', 'دين سابق للتطبيق'],
            ],
        f.origin,
        (id) => this.ff('origin', id),
      ),
      orgNote:
        f.origin === 'prior'
          ? 'لا يغيّر أي رصيد، يُضاف للذمم فقط.'
          : f.origin === 'credit'
            ? 'يُسجَّل ذمة عليك فقط. لا يُحسب مصروفاً عند الشراء ولا عند السداد.'
            : f.dir === 'due'
              ? 'ينقص رصيدك، ولا يُحسب مصروفاً.'
              : 'يزيد رصيدك، ولا يُحسب إيراداً.',
      fd: !!fd,
      pds: s.debts
        .filter((x) => this.debtLeft(x) > 0 || x.id === f.debt)
        .map((x) => ({
          name: (x.dir === 'owe' ? 'عليّ: ' : 'لي: ') + x.who,
          bal: 'المتبقي ' + this.fmt(this.debtLeft(x)),
          on: f.debt === x.id,
          pick: this.ff('debt', x.id),
        })),
      full: () => fd && this.setState({ f: { ...f, amt: (this.debtLeft(fd) / 1000).toFixed(3), err: '' } }),
      payNote: !fd ? '' : fd.dir === 'due' ? 'يزيد رصيدك وتنقص الذمة. لا يُحسب إيراداً جديداً.' : 'ينقص الرصيد والدين، ولا يُحسب مصروفاً.',
      save: () => this.saveForm(),
      saveT:
        f.id || f.debtId
          ? 'حفظ التعديل'
          : f.t === 'pay'
            ? fd && fd.dir === 'due'
              ? 'حفظ التحصيل'
              : 'حفظ السداد'
            : f.t === 'exp'
              ? 'حفظ المصروف'
              : f.t === 'inc'
                ? 'حفظ الإيراد'
                : 'حفظ الدين',
      tx: cur
        ? {
            ...this.row(cur),
            kind: { exp: 'مصروف', inc: 'إيراد', pay: 'سداد دين', col: 'تحصيل دين', lend: 'دين لي', borrow: 'دين عليّ' }[cur.t],
            date: this.dayName(cur.date) + ' ' + this.date(cur.date),
            made: this.when(cur.made),
            edited: cur.edited ? this.when(cur.edited) : 'لم تُعدَّل',
            note: cur.note || 'بلا ملاحظات',
            eff: this.fmt(this.effect(cur), true),
            rep: this.isExp(cur) ? 'يدخل في المصروفات' : cur.t === 'inc' ? 'يدخل في الإيرادات' : 'لا يدخل في الإيرادات ولا المصروفات',
            edit: cur.t === 'lend' || cur.t === 'borrow' ? this.editDebt(this.debtOf(cur)) : this.editTx(cur),
            del: this.del(cur),
            canEdit: true,
          }
        : {},
      confirm: s.confirm,
      delT: s.confirm ? 'تأكيد الحذف' : 'حذف',
      dd: cd
        ? {
            ...debtRow(cd),
            edit: this.editDebt(cd),
            del: this.delDebt(cd),
            delNote: s.confirm ? 'سيُحذف الدين مع دفعاته، ويعود الرصيد كما لو لم يُسجَّل.' : '',
            note: cd.note || 'بلا ملاحظات',
            made: this.date(cd.made),
            pays: s.txs
              .filter((t) => t.debt === cd.id && (t.t === 'pay' || t.t === 'col'))
              .map((t) => ({ d: this.date(t.date), v: this.fmt(t.a) })),
            none: !s.txs.some((t) => t.debt === cd.id && (t.t === 'pay' || t.t === 'col')),
          }
        : {},
      toast: s.toast,
      hasToast: !!s.toast,
      undo: s.undo,
      hasUndo: !!s.undo,
    };
  }
}
