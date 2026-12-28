import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const ItemSheet = ({ v }: V) => (
  <>
    <div className="scr" style={{ zIndex: '7' }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={v.mT}>
        <div className="rw">
          <h2>{v.mT}</h2>
          <button className="ib" aria-label="إغلاق" onClick={v.mClose}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div className="cat" style={{ width: '92px', flex: 'none' }}>
            <svg className="i" style={css(v.mLook.st)} viewBox="0 0 24 24" aria-hidden="true">
              <path d={v.mLook.ic}></path>
            </svg>
            <span className="cl">{v.mName}</span>
          </div>
          <label className="fld" style={{ flex: '1' }}>
            <span>اسم البند</span>
            <input className="in" maxLength={28} autoComplete="off" value={v.M.name} onChange={v.setMName} />
          </label>
        </div>
        {!!v.mErr && (
          <>
            <p className="err" role="alert">
              {v.M.err}
            </p>
          </>
        )}
        <div className="fld">
          <span>اللون: {v.colName}</span>
          <div className="sws">
            {v.swatches.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="swt" aria-label={x.name} aria-pressed={x.on} onClick={x.pick}>
                  <i style={css(x.st)}></i>
                </button>
              </Fragment>
            ))}
          </div>
        </div>
        <div className="fld">
          <span>الأيقونة</span>
          <input
            className="in"
            type="search"
            aria-label="بحث عن أيقونة"
            placeholder="ابحث: مطعم، مدرسة، دواء"
            value={v.M.iq}
            onChange={v.setIq}
          />
          <div className="icg">
            {v.icons.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="icb" aria-label={x.l} aria-pressed={x.on} onClick={x.pick}>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={x.d}></path>
                  </svg>
                </button>
              </Fragment>
            ))}
            {!!v.noIcons && (
              <>
                <p className="sm mut" style={{ gridColumn: '1 / -1', padding: '8px' }}>
                  لا توجد أيقونة بهذا الوصف. جرّب كلمة أخرى.
                </p>
              </>
            )}
          </div>
        </div>
        {!!v.mInc && (
          <>
            <button className="sw" role="switch" aria-checked={v.mSal} onClick={v.togSal}>
              <i></i>
              <span>
                <b>هذا البند راتب</b>
                <span className="sm mut" style={{ display: 'block' }}>
                  تسجيله يبدأ شهراً مالياً جديداً.
                </span>
              </span>
            </button>
          </>
        )}
        {!!v.noSubs && (
          <>
            <button className="link" onClick={v.openSubs}>
              إضافة تصنيفات فرعية، اختياري
            </button>
          </>
        )}
        {!!v.showSubs && (
          <>
            <div className="fld">
              <span>التصنيفات الفرعية</span>
              {v.mSubs.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <div className="rw">
                    <input className="in" style={{ flex: '1' }} aria-label="اسم التصنيف الفرعي" value={x.name} onChange={x.ren} />
                    <button className={x.cls} onClick={x.del}>
                      {x.delT}
                    </button>
                  </div>
                </Fragment>
              ))}
              <div className="rw">
                <input
                  className="in"
                  style={{ flex: '1' }}
                  aria-label="تصنيف فرعي جديد"
                  placeholder="تصنيف فرعي جديد"
                  value={v.M.ns}
                  onChange={v.setNs}
                />
                <button className="b2" style={{ flex: 'none' }} onClick={v.addSub}>
                  إضافة
                </button>
              </div>
            </div>
          </>
        )}
        {!!v.canDel && (
          <>
            <div className="pan">
              <p className="sm">{v.delNote}</p>
              <button className="b2 bred" onClick={v.delI}>
                {v.delIT}
              </button>
            </div>
          </>
        )}
        {!!v.isSys && (
          <>
            <p className="pan sm">هذا البند تستخدمه صفحة الفواتير. يمكن تعديله أو إخفاؤه، ولا يُحذف.</p>
          </>
        )}
        <div className="foot">
          <button className="btn" onClick={v.mSave}>
            {v.mSaveT}
          </button>
        </div>
      </div>
    </div>
  </>
);
