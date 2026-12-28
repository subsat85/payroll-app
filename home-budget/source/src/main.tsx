import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Controller } from './app/Controller';
import { Store } from './data/db';
import { createServices, remind } from './services';
import './styles/index.css';

function UpdateBar() {
  const {
    needRefresh: [ready, setReady],
    updateServiceWorker,
  } = useRegisterSW({
    // the app may stay open for days, so look for an update every few hours
    onRegisteredSW: (_url, reg) => void (reg && setInterval(() => void reg.update().catch(() => undefined), 6 * 36e5)),
  });
  if (!ready) return null;
  return (
    <div className="hb t-auto update alert" dir="rtl" role="status" style={{ background: 'var(--surface-raised)' }}>
      <span style={{ flex: 1 }}>يتوفر تحديث للتطبيق. بياناتك تبقى كما هي.</span>
      <button className="b2" onClick={() => void updateServiceWorker(true)}>
        تحديث
      </button>
      <button className="link" onClick={() => setReady(false)}>
        لاحقاً
      </button>
    </div>
  );
}
function Failure({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <main className="hb app t-auto" dir="rtl" lang="ar" style={{ padding: 24, gap: 16, justifyContent: 'center' }}>
      <h1>تعذّر فتح بياناتك</h1>
      <p>لم يُحذف أي شيء. أغلق النوافذ الأخرى للتطبيق ثم أعد المحاولة. التصفح الخاص يمنع التخزين على بعض الأجهزة.</p>
      <button className="btn" onClick={() => location.reload()}>
        إعادة المحاولة
      </button>
      <button className="link" onClick={() => setOpen(!open)}>
        تفاصيل الخطأ
      </button>
      {open && (
        <p className="pan sm" dir="ltr">
          {text}
        </p>
      )}
    </main>
  );
}

const root = createRoot(document.getElementById('root')!);
const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// built with `vite build --mode review`: a private trial page, without installation
const review = import.meta.env.MODE === 'review';
try {
  const store = await Store.open(),
    data = await store.load();
  root.render(
    <>
      <Controller data={data} services={createServices(store)} standalone={standalone || review} ios={ios} review={review} />
      <UpdateBar />
    </>,
  );
  if (data) void remind(data);
} catch (e) {
  root.render(
    <>
      <Failure text={String(e)} />
      <UpdateBar />
    </>,
  );
}
