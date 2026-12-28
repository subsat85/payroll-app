import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Reports = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '16px' }}>
      <div className="seg">
        {v.reps.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <button aria-pressed={x.on} onClick={x.pick}>
              {x.name}
            </button>
          </Fragment>
        ))}
      </div>
      <div className="rw" style={{ flexWrap: 'wrap' }}>
        <div className="rw" style={{ gap: '6px' }}>
          {!!v.repNav && (
            <>
              <button className="ib flat" aria-label="الفترة السابقة" disabled={v.noPrev} onClick={v.repPrev}>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7"></path>
                </svg>
              </button>
            </>
          )}
          <p className="mut">{v.repP}</p>
          {!!v.repNav && (
            <>
              <button className="ib flat" aria-label="الفترة التالية" disabled={v.noNext} onClick={v.repNext}>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7"></path>
                </svg>
              </button>
            </>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="b2" onClick={v.pdf}>
            {v.pdfT}
          </button>
          <button className="b2" onClick={v.xls}>
            {v.xlsT}
          </button>
        </div>
      </div>
    </section>
    <div className="g2 sec" style={{ gap: '28px' }}>
      {!!v.repCash && (
        <>
          <section className="sec card">
            <h2>من أول الفترة لآخرها</h2>
            <div>
              <div className="li rw">
                <span>{v.rstT}</span>
                <span className="num amt">{v.rst}</span>
              </div>
              <div className="li rw">
                <span>إيرادات</span>
                <span className="num amt pos">{v.rin}</span>
              </div>
              <div className="li rw">
                <span>مصروفات</span>
                <span className="num amt neg">{v.rex}</span>
              </div>
              <div className="li rw">
                <b>الإيرادات ناقص المصروفات</b>
                <span className="num amt">{v.rop}</span>
              </div>
              <div className="li rw">
                <span>حركة الذمم (سلف وتحصيل وسداد)</span>
                <span className="num amt deb">{v.rfin}</span>
              </div>
              <div className="li rw">
                <b>صافي التدفق النقدي</b>
                <span className="num amt">{v.rnet}</span>
              </div>
              <div className="li rw">
                <b>الرصيد آخر الفترة</b>
                <b className="num" style={{ fontSize: '20px' }}>
                  {v.ren}
                </b>
              </div>
            </div>
          </section>
        </>
      )}
      {!!v.repMonth && (
        <>
          <section className="sec card">
            <h2>مقارنة بالشهر السابق</h2>
            <div className="li rw">
              <span>التزامات الشهر القادم</span>
              <span className="num amt" style={{ color: 'var(--org)' }}>
                {v.nextBills}
              </span>
            </div>
            {!!v.noCmp && (
              <>
                <p className="pan">تظهر المقارنة بعد تسجيل راتب جديد يبدأ شهراً مالياً ثانياً.</p>
              </>
            )}
            {!!v.cmpOk && (
              <>
                <p className="sm">
                  <span className="tag warn">الشهر غير مكتمل</span> نقارن أول {v.cmpN} من أيام كل شهر
                </p>
                <div>
                  <div className="li rw">
                    <span>المصروفات</span>
                    <span>
                      <b className={v.cmp.dcls} style={{ display: 'inline' }}>
                        {v.cmp.d}
                      </b>{' '}
                      <span className="sm mut">{v.cmp.pct}</span>
                    </span>
                  </div>
                  <div className="li rw">
                    <span>الفرق بدون الفواتير</span>
                    <span className={v.cmp.fxc}>{v.cmp.fx}</span>
                  </div>
                  <div className="li rw">
                    <span>تغيّر الإيرادات</span>
                    <span className={`${v.cmp.icls} amt`}>{v.cmp.i}</span>
                  </div>
                  <div className="li rw">
                    <span>تغيّر الرصيد</span>
                    <span className="num amt">{v.cmp.b}</span>
                  </div>
                </div>
                <div className="two">
                  <div className="pan">
                    <b>الأكثر ارتفاعاً</b>
                    {v.cmp.up.map((x: any, i: number) => (
                      <Fragment key={x.id ?? i}>
                        <div className="sm">
                          <p>{x.name}</p>
                          <p className="num neg amt">{x.v}</p>
                        </div>
                      </Fragment>
                    ))}
                    {!!v.cmp.noUp && (
                      <>
                        <p className="sm mut">لا يوجد</p>
                      </>
                    )}
                  </div>
                  <div className="pan">
                    <b>الأكثر انخفاضاً</b>
                    {v.cmp.dn.map((x: any, i: number) => (
                      <Fragment key={x.id ?? i}>
                        <div className="sm">
                          <p>{x.name}</p>
                          <p className="num pos amt">{x.v}</p>
                        </div>
                      </Fragment>
                    ))}
                    {!!v.cmp.noDn && (
                      <>
                        <p className="sm mut">لا يوجد</p>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}
      {!!v.repDebt && (
        <>
          <section className="sec card">
            <div className="stats">
              <div>
                <span className="sm mut">مستحق لي</span>
                <b className="num pos">{v.due}</b>
              </div>
              <div>
                <span className="sm mut">مستحق عليّ</span>
                <b className="num neg">{v.owe}</b>
              </div>
            </div>
            <div>
              {v.allDebts.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="li" onClick={x.open}>
                    <span className="g">
                      <b>{x.who}</b>
                      <span className="sm mut">
                        {x.org}، {x.due}
                      </span>
                    </span>
                    <span style={{ textAlign: 'end' }}>
                      <b className="num">{x.left}</b>
                      <span className={x.cls}>{x.st}</span>
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
            {!!v.noAll && (
              <>
                <p className="pan">لا توجد ذمم مسجلة.</p>
              </>
            )}
          </section>
        </>
      )}
      {!!v.repCat && (
        <>
          <section className="sec card">
            <h2>المصروفات حسب البند</h2>
            {v.repCats.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div className="rw">
                    <span>{x.name}</span>
                    <span className="num amt">{x.sp}</span>
                  </div>
                  <div className="track">
                    <div style={css(x.bar)}></div>
                  </div>
                  <span className={`sm ${x.lcls}`}>
                    {x.left}
                    {x.al}
                  </span>
                  <span className="sm mut">{x.subT}</span>
                </div>
              </Fragment>
            ))}
            {!!v.noRepCats && (
              <>
                <p className="pan">لا توجد مصروفات أو مخصصات هذا الشهر.</p>
              </>
            )}
          </section>
          <section className="sec card">
            <h2>الإيرادات حسب البند</h2>
            <div>
              {v.repInc.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <div className="li">
                    <span className="ic" style={css(x.st)}>
                      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                        <path d={x.ic}></path>
                      </svg>
                    </span>
                    <b className="g">{x.name}</b>
                    <span className="num amt pos">{x.v}</span>
                  </div>
                </Fragment>
              ))}
            </div>
            {!!v.noRepInc && (
              <>
                <p className="pan">لا توجد إيرادات هذا الشهر.</p>
              </>
            )}
          </section>
        </>
      )}
    </div>
  </>
);
