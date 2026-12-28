import { Fragment } from 'react';
import type { V } from '../css';

export const WhySheet = ({ v }: V) => (
  <>
    <div className="scr" onClick={v.closeWhy}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="كيف حُسبت الحدود؟" onClick={v.stop}>
        <div className="rw">
          <h2>كيف حُسبت الحدود؟</h2>
          <button className="ib" aria-label="إغلاق" onClick={v.closeWhy}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>
        </div>
        <section className="sum">
          <h3>المتاح للتوزيع</h3>
          <div className="rw">
            <span>الرصيد الحالي</span>
            <b className="num">{v.bal}</b>
          </div>
          {v.parts.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <div className="sum" style={{ gap: '3px' }}>
                <div className="rw">
                  <span>{x.n}</span>
                  <b className="num">{x.v}</b>
                </div>
                {x.rows.map((y: any, i: number) => (
                  <Fragment key={y.id ?? i}>
                    <div className="rw sm mut" style={{ paddingInlineStart: '14px' }}>
                      <span>{y.n}</span>
                      <span className="num">{y.v}</span>
                    </div>
                  </Fragment>
                ))}
              </div>
            </Fragment>
          ))}
          <div className="rw" style={{ borderTop: '1px solid var(--line)', paddingTop: '9px' }}>
            <span>المتاح للتوزيع</span>
            <b className={v.monthC}>{v.monthV}</b>
          </div>
        </section>
        <section className="sum">
          <h3>حد اليوم</h3>
          <div className="rw">
            <span>المتاح قبل مصروف اليوم</span>
            <b className="num">{v.startV}</b>
          </div>
          <div className="rw">
            <span>مقسوماً على الأيام المتبقية</span>
            <b className="num">{v.monthN}</b>
          </div>
          <div className="rw" style={{ borderTop: '1px solid var(--line)', paddingTop: '9px' }}>
            <span>حد اليوم</span>
            <b className="num">{v.daily}</b>
          </div>
          <div className="rw">
            <span>صرفت اليوم</span>
            <b className="num">{v.spentT}</b>
          </div>
          <div className="rw">
            <span>باقي لك اليوم</span>
            <b className={v.todayC}>{v.todayV}</b>
          </div>
        </section>
        <section className="sum">
          <h3>حد {v.weekN}</h3>
          <p className="sm mut">حد اليوم مضروباً في {v.weekN}. هو جزء من المتاح نفسه، وليس مبلغاً إضافياً.</p>
          <div className="rw">
            <span>الحد</span>
            <b className="num">{v.weekL}</b>
          </div>
          <div className="rw">
            <span>الباقي بعد مصروف اليوم</span>
            <b className={v.weekC}>{v.weekV}</b>
          </div>
        </section>
        <section className="sum">
          <h3>دورة الميزانية</h3>
          <p>{v.mRange}</p>
          <p className="sm mut">{v.endNote}</p>
          <label className="fld">
            <span>موعد الراتب القادم</span>
            <input className="in" type="date" value={v.payV} onChange={v.setPay} />
          </label>
          {!!v.hasPay && (
            <>
              <button className="link" onClick={v.clrPay}>
                إلغاء الموعد
              </button>
            </>
          )}
        </section>
        <div className="pan sm">
          <p>إذا تجاوزت الحد في يوم، ينقص رصيدك فينخفض حد الأيام الباقية. وإذا وفّرت، يرتفع.</p>
          <p>الدفع من فاتورة مسجلة أو مبلغ محجوز لا يُحسب مرة ثانية، لأنه مخصوم مسبقاً.</p>
          {!!v.hasExpT && (
            <>
              <p>{v.expT}</p>
            </>
          )}
          {!!v.hasUnd && (
            <>
              <p>{v.undT}</p>
            </>
          )}
          <p>إعادة الحساب تغيّر الحدود فقط، ولا تمس أي عملية مسجلة.</p>
        </div>
        <div className="foot">
          <button className="btn" onClick={v.closeWhy}>
            تم
          </button>
        </div>
      </div>
    </div>
  </>
);
