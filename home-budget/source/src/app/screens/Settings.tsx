import { Fragment } from 'react';
import type { V } from '../css';

export const Settings = ({ v }: V) => (
  <>
    <div className="g2 sec" style={{ gap: '28px', paddingTop: '20px' }}>
      <section className="sec card">
        <h2>الرصيد الافتتاحي</h2>
        {!!v.noEditOpen && (
          <>
            <div className="rw">
              <div>
                <p className="num" style={{ fontSize: '26px', fontWeight: '600' }}>
                  {v.openV}
                </p>
                <p className="sm mut">بداية {v.openD}</p>
              </div>
              <button className="b2" onClick={v.startEdit}>
                تعديل
              </button>
            </div>
          </>
        )}
        {!!v.editOpen && (
          <>
            <div className="two">
              <label className="fld">
                <span>الرصيد JOD</span>
                <input className="in" inputMode="decimal" value={v.su.amt} onChange={v.suAmt} />
              </label>
              <label className="fld">
                <span>التاريخ</span>
                <input className="in" type="date" value={v.su.date} onChange={v.suDate} />
              </label>
            </div>
            {!!v.hasSe && (
              <>
                <p className="err" role="alert">
                  {v.su.err}
                </p>
              </>
            )}
            <div className="two">
              <button className="btn" onClick={v.begin}>
                حفظ
              </button>
              <button className="b2" onClick={v.stopEdit}>
                إلغاء
              </button>
            </div>
          </>
        )}
      </section>
      <section className="sec card">
        <h2>المظهر</h2>
        <div className="chips wr">
          {v.ths.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                {x.name}
              </button>
            </Fragment>
          ))}
        </div>
      </section>
      <section className="sec card">
        <h2>شكل الأرقام</h2>
        <div className="chips wr">
          {v.dgs.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                {x.name}
              </button>
            </Fragment>
          ))}
        </div>
      </section>
      <section className="sec card">
        <h2>أول أيام الأسبوع</h2>
        <div className="chips wr">
          {v.wks.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                {x.name}
              </button>
            </Fragment>
          ))}
        </div>
      </section>
      <section className="sec card">
        <h2>تنبيه الفواتير قبل</h2>
        <div className="chips wr">
          {v.rms.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                {x.name}
              </button>
            </Fragment>
          ))}
        </div>
      </section>
      <section className="sec card">
        <h2>الشهر المالي</h2>
        <p>
          <b>{v.mRange}</b>
        </p>
        <p className="sm mut">
          {v.startNote} {v.endNote}
        </p>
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
      <section className="sec card">
        <h2>إشعارات الجهاز</h2>
        <button className="sw" role="switch" aria-checked={v.notify} onClick={v.togNotify}>
          <i></i>
          <span>
            <b>إشعار بالفواتير المستحقة</b>
            <span className="sm mut" style={{ display: 'block' }}>
              يظهر عند فتح التطبيق. للتنبيه والتطبيق مغلق، أضف المواعيد إلى التقويم من صفحة الفواتير.
            </span>
          </span>
        </button>
      </section>
      {!!v.notStandalone && (
        <>
          <section className="pan">
            <b>تثبيت التطبيق</b>
            {!!v.ios && (
              <>
                <p className="mut">
                  من Safari اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية». التطبيق المثبّت له تخزين منفصل عن Safari، فانقل بياناتك إليه بنسخة
                  احتياطية.
                </p>
              </>
            )}
            {!!v.notIos && (
              <>
                <p className="mut">من قائمة المتصفح اختر «تثبيت التطبيق» ليفتح في نافذة خاصة ويعمل دون إنترنت.</p>
              </>
            )}
            {!!v.canInstall && (
              <>
                <button className="b2" onClick={v.install}>
                  تثبيت الآن
                </button>
              </>
            )}
          </section>
        </>
      )}
      <section className="sec card">
        <h2>البدء من جديد</h2>
        <p className="sm mut">يمسح الرصيد الافتتاحي وكل العمليات والذمم والفواتير. أنشئ نسخة احتياطية قبله.</p>
        <button className="b2 bred" onClick={v.doWipe}>
          {v.wipeT}
        </button>
        {!!v.wipeQ && (
          <>
            <button className="b2" onClick={v.noWipe}>
              إلغاء
            </button>
          </>
        )}
      </section>
    </div>
  </>
);
