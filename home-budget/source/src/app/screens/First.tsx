import type { V } from '../css';

export const First = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '40px', maxWidth: '520px', gap: '20px' }}>
      <p style={{ fontSize: '32px', fontWeight: '600', lineHeight: '1.35' }}>كم معك الآن؟</p>
      <p className="mut" style={{ fontSize: '17px' }}>
        اكتب مجموع مالك كاملاً كرقم واحد. كل إيراد أو مصروف بعده يُحسب عليه.
      </p>
      <div className="amtbox">
        <input
          className="amtin"
          inputMode="decimal"
          autoComplete="off"
          aria-label="الرصيد الافتتاحي بالدينار الأردني"
          placeholder="0.000"
          value={v.su.amt}
          onChange={v.suAmt}
        />
        <p className="sm mut">{v.suRead}</p>
      </div>
      <label className="fld">
        <span>ابتداءً من تاريخ</span>
        <input className="in" type="date" value={v.su.date} onChange={v.suDate} />
      </label>
      {!!v.hasSe && (
        <>
          <p className="err" role="alert">
            {v.su.err}
          </p>
        </>
      )}
      <button className="btn" onClick={v.begin}>
        البدء بهذا الرصيد
      </button>
      <button className="b2" onClick={v.zero}>
        البدء من صفر
      </button>
      <p className="sm mut">يمكنك تعديله لاحقاً من الإعدادات. الديون السابقة تُسجَّل في الذمم، وليس هنا.</p>
      {!!v.notStandalone && (
        <>
          <section className="pan">
            <b>ثبّت التطبيق قبل البدء</b>
            {!!v.ios && (
              <>
                <p className="mut">
                  من Safari اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية»، وابدأ من هناك. التطبيق المثبّت له تخزين منفصل، فلا تنتقل إليه بيانات
                  Safari تلقائياً.
                </p>
              </>
            )}
            {!!v.notIos && (
              <>
                <p className="mut">التثبيت يفتحه في نافذة خاصة ويحمي بياناته من تنظيف المتصفح.</p>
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
      <section className="sec">
        <b>عندك نسخة احتياطية؟</b>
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
              <div className="two">
                <button className="b2 bred" onClick={v.doRestore}>
                  استعادة
                </button>
                <button className="b2" onClick={v.cancelR}>
                  إلغاء
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </section>
  </>
);
