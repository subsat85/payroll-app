import { Fragment } from 'react';
import type { V } from '../css';

export const Backup = ({ v }: V) => (
  <>
    <div className="g2 sec" style={{ gap: '28px', paddingTop: '20px' }}>
      <section className="sec card">
        <h2>محتويات النسخة</h2>
        <div className="stats">
          <div>
            <span className="sm mut">العمليات</span>
            <b>{v.nT}</b>
          </div>
          <div>
            <span className="sm mut">الرصيد الافتتاحي</span>
            <b className="num">{v.nO}</b>
          </div>
          <div>
            <span className="sm mut">البنود والمخصصات</span>
            <b>{v.nC}</b>
          </div>
          <div>
            <span className="sm mut">الذمم</span>
            <b>{v.nD}</b>
          </div>
          <div>
            <span className="sm mut">دفعات الذمم</span>
            <b>{v.nP}</b>
          </div>
          <div>
            <span className="sm mut">الفواتير</span>
            <b>{v.nB}</b>
          </div>
          <div>
            <span className="sm mut">الدخل المتوقع</span>
            <b>{v.nE}</b>
          </div>
          <div>
            <span className="sm mut">الإعدادات</span>
            <b>مشمولة</b>
          </div>
        </div>
        <button className="btn" onClick={v.doBackup}>
          {v.backT}
        </button>
        <p className="sm">{v.lastB}</p>
        <p className="sm mut">بياناتك على هذا الجهاز فقط. احفظ الملف في مكان خاص، فهو غير مشفّر.</p>
      </section>
      <section className="sec card">
        <h2>استعادة نسخة</h2>
        <p className="mut">نفحص الملف ونعرض تاريخه ومحتوياته قبل أي تغيير.</p>
        <label className="b2 file">
          اختيار ملف النسخة
          <input type="file" accept="application/json,.json" onChange={v.pickBackup} />
        </label>
        {!!v.hasBErr && (
          <>
            <p className="err" role="alert">
              {v.bErr}
            </p>
          </>
        )}
        {!!v.rs && (
          <>
            <div className="pan">
              <div className="rw">
                <b>
                  نسخة <span className="num">{v.rAt}</span>
                </b>
                <span className="tag ok">الملف سليم</span>
              </div>
              <p className="sm">
                عدد العمليات {v.rN}، والرصيد الافتتاحي <span className="num">{v.rO}</span>.
              </p>
              <p className="err">ستُستبدل كل البيانات الحالية. ننشئ نسخة أمان منها أولاً.</p>
              <div className="two">
                <button className="b2 bred" onClick={v.doRestore}>
                  استبدال البيانات
                </button>
                <button className="b2" onClick={v.cancelR}>
                  إلغاء
                </button>
              </div>
            </div>
          </>
        )}
        {!!v.hasSafety && (
          <>
            <h3>نسخ الأمان على هذا الجهاز</h3>
            <div>
              {v.safety.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <div className="li">
                    <div className="g">
                      <b>{x.name}</b>
                      <span className="sm mut num">{x.d}</span>
                    </div>
                    <button className="b2" onClick={x.use}>
                      استعادة
                    </button>
                  </div>
                </Fragment>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  </>
);
