import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Ops = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '16px' }}>
      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          className="in"
          type="search"
          aria-label="بحث في العمليات"
          placeholder="ابحث باسم أو مبلغ أو ملاحظة"
          value={v.q}
          onChange={v.setQ}
        />
        <button className="b2" style={{ flex: 'none', minHeight: '48px' }} aria-expanded={v.showF} onClick={v.togF}>
          {v.fCount}
        </button>
      </div>
      <div className="seg">
        {v.fts.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <button aria-pressed={x.on} onClick={x.pick}>
              {x.name}
            </button>
          </Fragment>
        ))}
      </div>
      {!!v.showF && (
        <>
          <div className="pan">
            <span className="lab">التاريخ</span>
            <div className="chips wr">
              {v.fps.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                    {x.name}
                  </button>
                </Fragment>
              ))}
            </div>
            <span className="lab">البند</span>
            <div className="chips wr">
              {v.fcs.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="chip" aria-pressed={x.on} onClick={x.pick}>
                    {x.name}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        </>
      )}
      {!!v.noTx && (
        <>
          <div className="pan">
            <b>لا توجد عمليات بعد</b>
            <p className="mut">كل إيراد أو مصروف أو دفعة دين تسجّلها يظهر هنا مع تاريخه.</p>
            <button className="btn" onClick={v.add}>
              تسجيل أول عملية
            </button>
          </div>
        </>
      )}
      <div className="rw sm mut">
        <span>عدد العمليات: {v.count}</span>
        <button className="link" onClick={v.clear}>
          مسح التصفية
        </button>
      </div>
    </section>
    {!!v.empty && (
      <>
        <div className="pan">
          <b>لا توجد عمليات مطابقة</b>
          <p className="mut">غيّر كلمة البحث أو امسح التصفية.</p>
        </div>
      </>
    )}
    <div>
      {v.groups.map((g: any, i: number) => (
        <Fragment key={g.id ?? i}>
          <section style={{ marginBottom: '20px' }}>
            <h2 className="mut" style={{ fontSize: '14px', marginBottom: '8px' }}>
              {g.label}
            </h2>
            <div className="card flush">
              {g.rows.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <button className="li" onClick={x.open}>
                    <span className="ic" style={css(x.st)}>
                      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                        <path d={x.ic}></path>
                      </svg>
                    </span>
                    <span className="g">
                      <b>{x.title}</b>
                      <span className="sm mut">{x.sub}</span>
                    </span>
                    <span className={x.cls}>{x.amt}</span>
                  </button>
                </Fragment>
              ))}
            </div>
          </section>
        </Fragment>
      ))}
    </div>
  </>
);
