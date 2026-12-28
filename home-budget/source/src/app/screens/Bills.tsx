import { Fragment } from 'react';
import type { V } from '../css';

export const Bills = ({ v }: V) => (
  <>
    <section className="rw" style={{ paddingTop: '20px', flexWrap: 'wrap' }}>
      <div>
        <p className="mut">فواتير غير مدفوعة هذا الشهر</p>
        <p className="num" style={{ fontSize: '36px', fontWeight: '600', lineHeight: '1.3', color: 'var(--org)' }}>
          {v.billT} <small style={{ fontSize: '15px', fontWeight: '500' }}>JOD</small>
        </p>
      </div>
      {!!v.noNb && (
        <>
          <button className="b2" onClick={v.openNb}>
            إضافة فاتورة
          </button>
        </>
      )}
    </section>
    {!!v.hasNb && (
      <>
        <section className="sec card">
          <h2>{v.nbT}</h2>
          <label className="fld">
            <span>اسم الفاتورة</span>
            <input className="in" value={v.nb.name} onChange={v.nbName} />
          </label>
          <div className="two">
            <label className="fld">
              <span>القيمة المتوقعة JOD</span>
              <input className="in" inputMode="decimal" placeholder="0.000" value={v.nb.a} onChange={v.nbA} />
            </label>
            <label className="fld">
              <span>تاريخ الاستحقاق</span>
              <input className="in" type="date" value={v.nb.due} onChange={v.nbDue} />
            </label>
          </div>
          <span className="lab">التكرار</span>
          <div className="chips wr">
            {v.nbF.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                  {x.name}
                </button>
              </Fragment>
            ))}
          </div>
          <label className="fld">
            <span>ملاحظة، اختيارية</span>
            <input className="in" value={v.nb.note} onChange={v.nbNote} />
          </label>
          {!!v.isEvery && (
            <>
              <label className="fld">
                <span>كل كم يوم؟</span>
                <input className="in" inputMode="numeric" placeholder="30" value={v.every} onChange={v.nbE} />
              </label>
            </>
          )}
          <div className="two">
            <button className="btn" onClick={v.saveNb}>
              حفظ الفاتورة
            </button>
            <button className="b2" onClick={v.closeNb}>
              إلغاء
            </button>
          </div>
        </section>
      </>
    )}
    <div className="g2 sec" style={{ gap: '28px' }}>
      <section className="card">
        <h2>المستحقة والقادمة</h2>
        {v.openBills.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <div className="li" style={{ flexWrap: 'wrap' }}>
              <div className="g" style={{ flexBasis: '150px' }}>
                <b>{x.name}</b>
                <span className="sm mut">{x.sub}</span>
              </div>
              <div style={{ textAlign: 'end' }}>
                <b className="num">{x.a}</b>
                <span className={x.cls}>{x.st}</span>
              </div>
              <div style={{ display: 'flex', gap: '8px', flex: '1 1 100%' }}>
                <button className="b2" style={{ flex: '1', color: 'var(--em)' }} onClick={x.pay}>
                  دفع وتسجيل
                </button>
                <button className="b2" style={{ flex: '1' }} onClick={x.post}>
                  تأجيل أسبوعاً
                </button>
              </div>
              <div style={{ display: 'flex', gap: '20px', flex: '1 1 100%' }}>
                <button className="link" onClick={x.edit}>
                  تعديل
                </button>
                <button className="link del" onClick={x.del}>
                  حذف
                </button>
              </div>
            </div>
          </Fragment>
        ))}
        {!!v.noBills && (
          <>
            <div className="pan" style={{ marginTop: '12px' }}>
              <b>لا توجد فواتير</b>
              <p className="mut">أضف الكهرباء أو الماء أو الإيجار مع موعد الاستحقاق، ليُحجز مبلغها من المتاح للصرف.</p>
            </div>
          </>
        )}
      </section>
      <section>
        {!!v.hasPaid && (
          <>
            <div className="card">
              <h2>مدفوعة هذا الشهر</h2>
              {v.paidBills.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="li" onClick={x.open}>
                    <span className="g">
                      <b>{x.name}</b>
                      <span className="tag ok">دُفعت {x.d}</span>
                    </span>
                    <span className="num amt">{x.a}</span>
                  </button>
                </Fragment>
              ))}
            </div>
          </>
        )}
        <div className="sec card" style={{ marginTop: '20px' }}>
          <b>تذكير يعمل والتطبيق مغلق</b>
          <p className="sm mut">iPhone لا يسمح للتطبيق بجدولة إشعار بلا خادم. أضف مواعيد الفواتير إلى تقويم iPhone، وهو ينبّهك في وقتها.</p>
          <button className="b2" onClick={v.ics}>
            إضافة المواعيد للتقويم
          </button>
        </div>
      </section>
    </div>
  </>
);
