import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Debts = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '16px' }}>
      <div className="seg">
        {v.dt.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <button aria-pressed={x.on} onClick={x.pick}>
              {x.name}
            </button>
          </Fragment>
        ))}
      </div>
      <div className="rw" style={{ flexWrap: 'wrap' }}>
        <div>
          <p className="mut">{v.dTotT}</p>
          <p className="num" style={{ fontSize: '36px', fontWeight: '600', lineHeight: '1.3' }}>
            {v.dTot} <small style={{ fontSize: '15px', fontWeight: '500' }}>JOD</small>
          </p>
        </div>
        <button className="b2" onClick={v.addDebt}>
          تسجيل دين
        </button>
      </div>
    </section>
    <div className="lst">
      {v.debtRows.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="rw" style={{ width: '100%', minHeight: '48px' }} onClick={x.open}>
              <span>
                <b style={{ display: 'block', fontSize: '16px' }}>{x.who}</b>
                <span className="sm mut">
                  {x.org}، {x.due}
                </span>
              </span>
              <span className={x.cls}>{x.st}</span>
            </button>
            <div className="track">
              <div style={css(x.bar)}></div>
            </div>
            <div className="rw">
              <span className="sm">
                المتبقي <b className="num">{x.left}</b> من <span className="num">{x.orig}</span>
              </span>
              {!!x.can && (
                <>
                  <button className="b2" onClick={x.pay}>
                    {x.act}
                  </button>
                </>
              )}
            </div>
          </section>
        </Fragment>
      ))}
    </div>
    {!!v.noDebts && (
      <>
        <div className="pan">
          <b>لا توجد ذمم مسجلة</b>
          <p className="mut">سجّل ديناً عليك أو لك، حتى لو كان قبل استخدام التطبيق.</p>
        </div>
      </>
    )}
    <p className="sm mut">الذمم منفصلة عن الإيرادات والمصروفات. الدفعة تغيّر رصيدك والمتبقي معاً في عملية واحدة.</p>
  </>
);
