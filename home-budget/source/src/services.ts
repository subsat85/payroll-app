/** Connects the screens to the device: database, files, notifications and storage. */
import type { Pending, Services } from './app/Controller';
import { createBackup, findProblem, readBackup } from './data/backup';
import { fromTables, TABLES, type Tables } from './data/records';
import type { Store } from './data/db';
import { debtLeft } from './domain/finance';
import { addDays, todayInAmman } from './domain/dates';
import { plainMoney } from './domain/money';
import type { Data } from './domain/types';
import { deliver } from './export/files';

const stamp = () => todayInAmman();
const bytes = async (path: string) => {
  const r = await fetch(new URL(path, document.baseURI));
  if (!r.ok) throw new Error(path);
  return r.arrayBuffer();
};

export function createServices(store: Store): Services {
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('home-budget') : null;
  const announce = () => channel?.postMessage('changed');
  const restore = (tables: Tables, reason: string): Pending => {
    const d = fromTables(tables);
    return {
      at: '',
      txs: d.txs.length,
      open: d.open ?? 0,
      apply: async () => {
        await store.replaceAll(tables, reason);
        announce();
        return (await store.load())!;
      },
    };
  };
  return {
    save: async (d) => {
      if (await store.save(d, todayInAmman())) announce();
    },
    reload: () => store.load(),
    async makeBackup() {
      await store.idle();
      const { text, file } = await createBackup(await store.readTables());
      await deliver(new Blob([text], { type: 'application/json' }), `home-budget-backup-${stamp()}.json`);
      await store.noteBackup({ counts: file.counts, checksum: file.checksum, at: file.createdAt });
      return file.createdAt;
    },
    async inspectBackup(f) {
      const { file } = await readBackup(await f.text());
      return { ...restore(file.tables, 'قبل استعادة نسخة'), at: file.createdAt };
    },
    async safetyCopies() {
      return (await store.safetyCopies()).flatMap((c) => {
        const tables = Object.fromEntries(TABLES.map((n) => [n, c.tables[n] ?? []])) as unknown as Tables;
        return findProblem(tables) ? [] : [{ at: c.at, reason: c.reason, view: { ...restore(tables, 'قبل استعادة نسخة'), at: c.at } }];
      });
    },
    wipe: async () => {
      await store.replaceAll(null, 'قبل مسح البيانات');
      announce();
    },
    async exportExcel(d, r) {
      const { excelBlob } = await import('./export/excel');
      await deliver(await excelBlob(d, r.range, r.today), `home-budget-${r.range[0]}_${r.range[1]}.xlsx`);
    },
    async exportPdf(d, r) {
      const [{ pdfBytes }, regular, bold] = await Promise.all([
        import('./export/pdf'),
        bytes('fonts/Regular.ttf'),
        bytes('fonts/SemiBold.ttf'),
      ]);
      await deliver(
        new Blob([(await pdfBytes(d, r, { regular, bold })) as BlobPart], { type: 'application/pdf' }),
        `home-budget-${r.kind}-${r.range[1]}.pdf`,
      );
    },
    async exportCalendar(d) {
      const { calendarText } = await import('./export/calendar');
      await deliver(new Blob([calendarText(d)], { type: 'text/calendar' }), 'home-budget-bills.ics');
    },
    askNotifications: async () => 'Notification' in window && (await Notification.requestPermission()) === 'granted',
    persistStorage: () => void navigator.storage?.persist?.().catch(() => false),
    onChange(f) {
      if (!channel) return () => undefined;
      channel.onmessage = f;
      return () => channel.close();
    },
  };
}

/** Shows due bills once a day when the app opens, if the user allowed it. The in-app list is always the main place. */
export async function remind(d: Data): Promise<void> {
  const today = todayInAmman(),
    limit = addDays(today, d.remind);
  const due = d.bills.filter((b) => b.due <= limit).sort((a, b) => a.due.localeCompare(b.due));
  const late = d.debts.filter((x) => x.due && x.due <= limit && debtLeft(d, x) > 0).length;
  const count = due.length + late,
    nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  await (count ? nav.setAppBadge?.(count) : nav.clearAppBadge?.())?.catch(() => undefined);
  if (!d.notify || !count || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if (localStorage.getItem('hb-reminded') === today) return;
    localStorage.setItem('hb-reminded', today);
  } catch {
    return;
  }
  const reg = await navigator.serviceWorker?.getRegistration();
  const body =
    due
      .slice(0, 3)
      .map((b) => `${b.name}: ${plainMoney(b.a)}، ${b.due < today ? 'متأخرة' : b.due === today ? 'اليوم' : b.due}`)
      .join('\n') || 'لديك ذمم مستحقة';
  await reg?.showNotification('فواتير ومستحقات', { body, lang: 'ar', dir: 'rtl', icon: 'icons/192.png', tag: 'due' });
}
