import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Cats = ({ v }: V) => (
  <>
    <section className="sec" style={{ paddingTop: '12px' }}>
      <div className="seg">
        {v.mks.map((x: any, i: number) => (
          <Fragment key={x.id ?? i}>
            <button aria-pressed={x.on} onClick={x.pick}>
              {x.name}
            </button>
          </Fragment>
        ))}
      </div>
      <div className="rw">
        <button className="btn" style={{ flex: '1', maxWidth: '320px' }} onClick={v.addItem}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M12 5v14"></path>
          </svg>
          إضافة بند
        </button>
        <button className="b2" style={{ minHeight: '50px' }} aria-pressed={v.mo} onClick={v.togMo}>
          {v.moT}
        </button>
      </div>
      {!!v.manySearch && (
        <>
          <input className="in" type="search" aria-label="بحث في البنود" placeholder="ابحث عن بند" value={v.mq} onChange={v.setMq} />
        </>
      )}
      {!!v.mo && (
        <>
          <p className="sm mut">
            اسحب من المقبض أو استخدم الأسهم. هذا ترتيب الظهور في شاشة الإدخال، أما أولوية التمويل فمن صفحة الميزانية.
          </p>
        </>
      )}
    </section>
    <div className="card flush" ref={v.dragBox}>
      {v.mRows.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <div className="li" data-row={x.id}>
            <span className="ic" style={css(x.st)}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d={x.ic}></path>
              </svg>
            </span>
            <button className="g itb" onClick={x.edit}>
              <b>{x.name}</b>
              <span className="sm mut">{x.meta}</span>
            </button>
            {!!v.noMo && (
              <>
                <button className="ib flat" aria-label={x.hideL} onClick={x.hide}>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0 M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"></path>
                  </svg>
                </button>
              </>
            )}
            {!!v.mo && (
              <>
                <button className="ib flat" aria-label="تحريك للأعلى" disabled={x.first} onClick={x.up}>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M0 0m18 15-6-6-6 6"></path>
                  </svg>
                </button>
                <button className="ib flat" aria-label="تحريك للأسفل" disabled={x.last} onClick={x.down}>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M0 0m6 9 6 6 6-6"></path>
                  </svg>
                </button>
                <button
                  className="ib grip"
                  aria-label={x.moveL}
                  onPointerDown={x.grab}
                  onPointerMove={v.dragMove}
                  onPointerUp={v.dragEnd}
                  onPointerCancel={v.dragEnd}
                  onKeyDown={x.keys}
                >
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M8 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M8 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M14 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path>
                  </svg>
                </button>
              </>
            )}
          </div>
        </Fragment>
      ))}
    </div>
    {!!v.noRows && (
      <>
        <p className="pan">لا يوجد بند مطابق. يمكنك إضافته الآن.</p>
      </>
    )}
    {!!v.hasH && (
      <>
        <section className="sec">
          <button className="b2" style={{ alignSelf: 'flex-start' }} aria-expanded={v.showH} onClick={v.togH}>
            {v.hT}
          </button>
          {!!v.showH && (
            <>
              <div className="card flush">
                {v.hRows.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <div className="li">
                      <span className="ic" style={css(x.st)}>
                        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                          <path d={x.ic}></path>
                        </svg>
                      </span>
                      <button className="g itb" onClick={x.edit}>
                        <b>{x.name}</b>
                        <span className="sm mut">{x.meta}</span>
                      </button>
                      <button className="b2" onClick={x.show}>
                        إظهار
                      </button>
                    </div>
                  </Fragment>
                ))}
              </div>
            </>
          )}
        </section>
      </>
    )}
    {!!v.hasA && (
      <>
        <section className="sec">
          <button className="b2" style={{ alignSelf: 'flex-start' }} aria-expanded={v.showA} onClick={v.togA}>
            {v.aT}
          </button>
          {!!v.showA && (
            <>
              <div className="card flush">
                {v.aRows.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <div className="li">
                      <span className="ic" style={css(x.st)}>
                        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                          <path d={x.ic}></path>
                        </svg>
                      </span>
                      <button className="g itb" onClick={x.edit}>
                        <b>{x.name}</b>
                        <span className="sm mut">{x.meta}</span>
                      </button>
                      <button className="b2" onClick={x.show}>
                        استعادة
                      </button>
                    </div>
                  </Fragment>
                ))}
              </div>
            </>
          )}
        </section>
      </>
    )}
  </>
);
