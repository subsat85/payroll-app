import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const FormSheet = ({ v }: V) => (
  <>
    <div className="rw">
      <h2>{v.formT}</h2>
      <button className="ib" aria-label="إغلاق" onClick={v.close}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
    </div>
    {!!v.hasTabs && (
      <>
        <div className="seg">
          {v.ftabs.map((x: any, i: number) => (
            <Fragment key={x.id ?? i}>
              <button aria-pressed={x.on} onClick={x.pick}>
                {x.name}
              </button>
            </Fragment>
          ))}
        </div>
      </>
    )}
    <div className="amtbox">
      <input
        className="amtin"
        inputMode="decimal"
        autoComplete="off"
        aria-label="المبلغ بالدينار الأردني"
        placeholder="0.000"
        value={v.F.amt}
        onChange={v.setAmt}
      />
      <p className="sm mut">{v.read}</p>
    </div>
    {!!v.hasErr && (
      <>
        <p className="err" role="alert">
          {v.F.err}
        </p>
      </>
    )}
    {!!v.fPay && (
      <>
        <div className="fld">
          <span>الذمة</span>
          <div className="chips">
            {v.pds.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="acc" aria-pressed={x.on} onClick={x.pick}>
                  {x.name}
                  <small className="num">{x.bal}</small>
                </button>
              </Fragment>
            ))}
          </div>
          {!!v.noDebtSel && (
            <>
              <p className="pan sm">لا توجد ذمم غير مسددة. سجّل الدين أولاً من «دين جديد».</p>
            </>
          )}
          {!!v.fd && (
            <>
              <button className="link" onClick={v.full}>
                كامل المبلغ المتبقي
              </button>
              <p className="pan sm">{v.payNote}</p>
            </>
          )}
        </div>
      </>
    )}
    {!!v.fDebt && (
      <>
        {!!v.newDebt && (
          <>
            <div className="chips wr">
              {v.dirs.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                    {x.name}
                  </button>
                </Fragment>
              ))}
            </div>
          </>
        )}
        <label className="fld">
          <span>اسم الشخص أو الجهة</span>
          <input className="in" value={v.F.who} onChange={v.setWho} />
        </label>
        {!!v.newDebt && (
          <>
            <div className="fld">
              <span>كيف نشأ الدين؟</span>
              <div className="chips wr">
                {v.orgs.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                      {x.name}
                    </button>
                  </Fragment>
                ))}
              </div>
              <p className="pan sm">{v.orgNote}</p>
            </div>
          </>
        )}
        <label className="fld">
          <span>تاريخ الاستحقاق، اختياري</span>
          <input className="in" type="date" value={v.F.due} onChange={v.setDue} />
        </label>
      </>
    )}
    {!!v.isGrid && (
      <>
        <div className="fld">
          <span>{v.gT}</span>
          {!!v.gSearch && (
            <>
              <input className="in" type="search" aria-label="بحث عن بند" placeholder="ابحث عن بند" value={v.iq} onChange={v.setIqF} />
            </>
          )}
          {!!v.noHit && (
            <>
              <p className="sm mut">{v.noHitT}</p>
            </>
          )}
          <div className="catg">
            {v.fcats.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="cat" aria-pressed={x.on} onClick={x.pick}>
                  <svg className="i" style={css(x.st)} viewBox="0 0 24 24" aria-hidden="true">
                    <path d={x.ic}></path>
                  </svg>
                  <span className="cl">{x.name}</span>
                </button>
              </Fragment>
            ))}
            <button className="cat add" onClick={v.newItem}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M12 5v14"></path>
              </svg>
              <span className="cl">{v.addT}</span>
            </button>
          </div>
          {!!v.moreB && (
            <>
              <button className="link" onClick={v.showAll}>
                {v.moreT}
              </button>
            </>
          )}
          {!!v.hasSubs && (
            <>
              <div className="chips">
                {v.fsubs.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                      {x.name}
                    </button>
                  </Fragment>
                ))}
              </div>
            </>
          )}
        </div>
      </>
    )}
    {!!v.fInc && (
      <>
        <div className="fld">
          <button className="link" onClick={v.toCol}>
            تحصيل دين سابق مسجّل في الذمم
          </button>
          {!!v.isSal && (
            <>
              <button className="sw" role="switch" aria-checked={v.cyc} onClick={v.togCyc}>
                <i></i>
                <span>
                  <b>يبدأ شهراً مالياً جديداً</b>
                  <span className="sm mut" style={{ display: 'block' }}>
                    أوقفه إذا كان المبلغ دفعة أو سلفة من الراتب.
                  </span>
                </span>
              </button>
            </>
          )}
        </div>
      </>
    )}
    <div className="fld">
      <span>التاريخ</span>
      <div style={{ display: 'flex', gap: '8px' }}>
        {v.dts.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <button className="chip" aria-pressed={x.on} onClick={x.pick}>
              {x.name}
            </button>
          </Fragment>
        ))}
        <input
          className="in"
          style={{ minHeight: '44px', flex: '1' }}
          type="date"
          aria-label="تاريخ آخر"
          value={v.F.date}
          onChange={v.setDate}
        />
      </div>
    </div>
    {!!v.noNote && (
      <>
        <button className="link" onClick={v.openNote}>
          إضافة ملاحظة
        </button>
      </>
    )}
    {!!v.showNote && (
      <>
        <label className="fld">
          <span>ملاحظة، اختيارية</span>
          <input className="in" type="text" value={v.F.note} onChange={v.setNote} />
        </label>
      </>
    )}
    <div className="foot" style={{ flexDirection: 'column' }}>
      <div className="rw sm">
        <span className="mut">رصيدك بعد الحفظ</span>
        <b className="num">{v.aft}</b>
      </div>
      <button className="btn" onClick={v.save}>
        {v.saveT}
      </button>
    </div>
  </>
);
