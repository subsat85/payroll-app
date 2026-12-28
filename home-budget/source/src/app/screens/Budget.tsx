import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Budget = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '20px' }}>
      <div className="stats s4">
        <div>
          <span className="sm mut">مال الشهر</span>
          <b className="num">{v.pool}</b>
        </div>
        <div>
          <span className="sm mut">خطة الميزانية</span>
          <b className="num">{v.plan}</b>
        </div>
        <div>
          <span className="sm mut">{v.unT}</span>
          <b className={v.unCls}>{v.un}</b>
        </div>
        <div>
          <span className="sm mut">المصروف فعلياً</span>
          <b className="num neg">{v.mSp}</b>
        </div>
      </div>
      <p className="sm mut">
        مال الشهر هو رصيد أول الشهر مع إيراداته. اكتب المبلغ الشهري لكل تصنيف، والتوزيع يموّلها تلقائياً من الأعلى إلى الأسفل. المخصص خطة وليس
        مصروفاً.
      </p>
    </section>
    <section className="sec card">
      <div className="rw">
        <h2>دخل متوقع</h2>
        {!!v.noNe && (
          <>
            <button className="b2" onClick={v.openNe}>
              إضافة
            </button>
          </>
        )}
      </div>
      {!!v.noExps && (
        <>
          <p className="sm mut">سجّل راتباً أو مبلغاً تنتظره. لا يدخل في رصيدك ولا في المتاح للصرف قبل وصوله.</p>
        </>
      )}
      {v.exps.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <div className="li">
            <div className="g">
              <b>{x.name}</b>
              <span className="sm mut">{x.d}</span>
            </div>
            <span className="num amt">{x.a}</span>
            <button className="b2" onClick={x.got}>
              وصل
            </button>
            <button className="link del" onClick={x.del}>
              حذف
            </button>
          </div>
        </Fragment>
      ))}
      {!!v.hasNe && (
        <>
          <div className="chips wr">
            {v.neS.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                  {x.name}
                </button>
              </Fragment>
            ))}
          </div>
          <div className="two">
            <label className="fld">
              <span>المبلغ JOD</span>
              <input className="in" inputMode="decimal" placeholder="0.000" value={v.ne.a} onChange={v.neA} />
            </label>
            <label className="fld">
              <span>التاريخ المتوقع</span>
              <input className="in" type="date" value={v.ne.date} onChange={v.neD} />
            </label>
          </div>
          <div className="two">
            <button className="btn" onClick={v.saveNe}>
              حفظ المتوقع
            </button>
            <button className="b2" onClick={v.closeNe}>
              إلغاء
            </button>
          </div>
        </>
      )}
    </section>
    <section className="sec card">
      <div className="rw">
        <h2>مبالغ محجوزة</h2>
        {!!v.noNr && (
          <>
            <button className="b2" onClick={v.openNr}>
              حجز مبلغ
            </button>
          </>
        )}
      </div>
      {!!v.noRsv && (
        <>
          <p className="sm mut">
            احجز مبلغاً لحالة معينة أو خطة قادمة، فيخرج من المتاح للصرف ويبقى ضمن رصيدك. ولخطة تتكرر، فعّل «حجز كل شهر» على التصنيف.
          </p>
        </>
      )}
      {v.rsvs.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <div className="li">
            <div className="g">
              <b>{x.name}</b>
              <span className="sm mut">{x.d}</span>
            </div>
            <span className="num amt">{x.a}</span>
            <button className="b2" onClick={x.use}>
              صرف
            </button>
            <button className="link del" onClick={x.del}>
              إلغاء
            </button>
          </div>
        </Fragment>
      ))}
      {!!v.hasNr && (
        <>
          <label className="fld">
            <span>سبب الحجز</span>
            <input className="in" value={v.nr.name} onChange={v.nrN} />
          </label>
          <div className="two">
            <label className="fld">
              <span>المبلغ JOD</span>
              <input className="in" inputMode="decimal" placeholder="0.000" value={v.nr.a} onChange={v.nrA} />
            </label>
            <label className="fld">
              <span>الموعد، اختياري</span>
              <input className="in" type="date" value={v.nr.date} onChange={v.nrD} />
            </label>
          </div>
          <div className="two">
            <button className="btn" onClick={v.saveNr}>
              حفظ الحجز
            </button>
            <button className="b2" onClick={v.closeNr}>
              إلغاء
            </button>
          </div>
        </>
      )}
    </section>
    <div className="lst">
      {v.budget.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="rw">
              <span className="ic" style={css(x.st)}>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={x.ic}></path>
                </svg>
              </span>
              <b style={{ flex: '1' }}>{x.name}</b>
              <span className="num amt">{x.pct}</span>
            </div>
            <div className="track">
              <div style={css(x.bar)}></div>
            </div>
            <div className="rw sm">
              <span>
                صُرف <span className="num">{x.sp}</span>
              </span>
              <span className={x.lcls}>{x.left}</span>
            </div>
            {!!x.short && (
              <>
                <p className="sm" style={{ color: 'var(--org)' }}>
                  {x.shortT}
                </p>
              </>
            )}
            <div className="rw">
              <button className="b2 sm" aria-pressed={x.lock} onClick={x.tog}>
                {x.lockName}
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {!!x.notTop && (
                  <>
                    <button className="ib" aria-label="رفع أولوية التمويل" onClick={x.rise}>
                      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 19V5M6 11l6-6 6 6"></path>
                      </svg>
                    </button>
                  </>
                )}
                <input
                  className="in num"
                  style={{ width: '104px', minHeight: '40px', textAlign: 'center', fontWeight: '600', padding: '0 6px' }}
                  inputMode="decimal"
                  placeholder="0.000"
                  aria-label="المبلغ الشهري"
                  value={x.raw}
                  onChange={x.type}
                />
              </div>
            </div>
          </section>
        </Fragment>
      ))}
    </div>
  </>
);
