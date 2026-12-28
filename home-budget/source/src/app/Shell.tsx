import { Fragment } from 'react';
import type { V } from './css';
import { Home } from './screens/Home';
import { Ops } from './screens/Ops';
import { Budget } from './screens/Budget';
import { Debts } from './screens/Debts';
import { More } from './screens/More';
import { Bills } from './screens/Bills';
import { Reports } from './screens/Reports';
import { Cats } from './screens/Cats';
import { Settings } from './screens/Settings';
import { Backup } from './screens/Backup';
import { First } from './screens/First';
import { FormSheet } from './screens/FormSheet';
import { TxSheet } from './screens/TxSheet';
import { DebtSheet } from './screens/DebtSheet';
import { ItemSheet } from './screens/ItemSheet';
import { WhySheet } from './screens/WhySheet';

export const Shell = ({ v }: V) => (
  <div className={v.themeCls} dir="rtl" lang="ar">
    <header className="top">
      {!!v.sub && (
        <>
          <button className="ib" aria-label="رجوع إلى المزيد" onClick={v.back}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7"></path>
            </svg>
          </button>
        </>
      )}
      <div>
        <h1>{v.title}</h1>
        <p className="demo">{v.todayText}</p>
      </div>
      {!!v.hasAlerts && (
        <>
          <button className="b2 bred" onClick={v.toBills}>
            تنبيهات: {v.alertN}
          </button>
        </>
      )}
    </header>
    {!!v.saveErr && (
      <>
        <div className="bar-msg err" role="alert">
          <span>لم تُحفظ آخر عملية على الجهاز. تأكد من وجود مساحة ثم أعد المحاولة.</span>
          <button className="b2" onClick={v.retry}>
            إعادة المحاولة
          </button>
        </div>
      </>
    )}
    <main className="main" ref={v.boxRef}>
      <div className="wrap">
        {v.is.home && <Home v={v} />}

        {v.is.ops && <Ops v={v} />}

        {v.is.budget && <Budget v={v} />}

        {v.is.debts && <Debts v={v} />}

        {v.is.more && <More v={v} />}

        {v.is.bills && <Bills v={v} />}

        {v.is.reports && <Reports v={v} />}

        {v.is.cats && <Cats v={v} />}

        {v.is.settings && <Settings v={v} />}

        {v.is.backup && <Backup v={v} />}

        {v.is.first && <First v={v} />}
      </div>
    </main>

    {!!v.notFirst && (
      <>
        <div className="dock">
          <nav className="nav" aria-label="التنقل الرئيسي">
            {v.nav.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button aria-pressed={x.on} onClick={x.pick}>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={x.ic}></path>
                  </svg>
                  {x.name}
                </button>
              </Fragment>
            ))}
          </nav>
          <button className="btn plus" aria-label="إضافة عملية" onClick={v.add}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M12 5v14"></path>
            </svg>
            <span>إضافة عملية</span>
          </button>
        </div>
      </>
    )}

    {!!v.sheet && (
      <>
        <div className="scr">
          <div className="sheet" role="dialog" aria-modal="true">
            {!!v.isForm && <FormSheet v={v} />}
            {!!v.isTx && <TxSheet v={v} />}
            {!!v.isDebt && <DebtSheet v={v} />}
          </div>
        </div>
      </>
    )}
    {!!v.hasItm && <ItemSheet v={v} />}
    {!!v.why && <WhySheet v={v} />}
    {!!v.hasToast && (
      <>
        <div className="toast" role="status">
          <span>{v.toast}</span>
          {!!v.hasUndo && (
            <>
              <button onClick={v.undo}>تراجع</button>
            </>
          )}
        </div>
      </>
    )}
  </div>
);
