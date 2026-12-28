import { Fragment } from 'react';
import { css } from '../css';
import type { V } from '../css';

export const Home = ({ v }: V) => (
  <>
    <div className="cols">
      <div className="sec">
        <section className={v.heroCls} aria-label="حدود الإنفاق">
          <div className="rw">
            <h2>حدود الإنفاق</h2>
            <span className="rfw">
              <button className="rf" aria-label="إعادة حساب الميزانية" onClick={v.recalc}>
                <svg className="i" style={css(v.spinSt)} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"></path>
                </svg>
              </button>
              {!!v.tip && (
                <>
                  <span className="tip" role="tooltip">
                    إعادة حساب الميزانية
                  </span>
                </>
              )}
            </span>
          </div>
          <button className="dial" aria-haspopup="dialog" onClick={v.openWhy}>
            <span className="arc" style={css(v.arc)}></span>
            <span className="disk">
              <span className="sm mut">{v.heroT}</span>
              <span className={v.bigCls} style={css(v.bigSt)}>
                {v.heroV}
              </span>
              <span className="sm mut">JOD</span>
            </span>
          </button>
          {!!v.over && (
            <>
              <p className="alert bad sm">
                <span>بسبب التجاوز، يصبح الحد اليومي {v.nextD} JOD لبقية الأيام.</span>
              </p>
            </>
          )}
          {!!v.short && (
            <>
              <p className="alert bad sm">
                <span>الرصيد لا يغطي الالتزامات والمبالغ المحجوزة. النقص {v.shortV} JOD.</span>
              </p>
            </>
          )}
          <div className="two pan" style={{ display: 'grid' }}>
            <div className="k">
              <span className="sm mut">حد اليوم</span>
              <b className="num">{v.daily}</b>
              <span className="sm mut">
                صرفت <span className="num">{v.spentT}</span>
              </span>
            </div>
            <div className="k">
              <span className="sm mut">حد {v.weekN}</span>
              <b className="num">{v.weekL}</b>
              <span className="sm mut">
                باقي <span className={v.weekC}>{v.weekV}</span>
              </span>
            </div>
          </div>
          <div className="sum">
            <div className="rw">
              <span>الرصيد الحالي</span>
              <b className="num">{v.bal}</b>
            </div>
            <div className="rw">
              <span>الالتزامات المحجوزة</span>
              <b className="num">{v.resv}</b>
            </div>
            <div className="rw" style={{ borderTop: '1px solid var(--line)', paddingTop: '9px' }}>
              <span>المتاح للتوزيع</span>
              <b className={v.monthC}>{v.monthV}</b>
            </div>
            <div className="rw">
              <span>الأيام المتبقية</span>
              <b className="num">{v.monthN}</b>
            </div>
          </div>
          <button className="link" style={{ alignSelf: 'center' }} aria-haspopup="dialog" onClick={v.openWhy}>
            كيف حُسبت الحدود؟
          </button>
        </section>
        <div className="two">
          <button className="btn" onClick={v.add}>
            إضافة مصروف
          </button>
          <button className="b2" style={{ minHeight: '50px', color: 'var(--em)' }} onClick={v.addInc}>
            إضافة إيراد
          </button>
        </div>
        {!!v.oldBackup && (
          <>
            <div className="pan">
              <b>احفظ نسخة احتياطية</b>
              <p className="sm mut">بياناتك على هذا الجهاز فقط، ومر وقت دون نسخة.</p>
              <button className="b2" onClick={v.toBackup}>
                فتح النسخ الاحتياطي
              </button>
            </div>
          </>
        )}
        {!!v.isZero && (
          <>
            <p className="pan">رصيدك صفر الآن. سجّل أول إيراد ليبدأ حساب المبلغ المتاح للصرف.</p>
          </>
        )}
        {!!v.hasAlerts && (
          <>
            <section className="card">
              <h2>تحتاج انتباهك</h2>
              {v.alerts.map((x: any, i: number) => (
                <Fragment key={x.id ?? i}>
                  <div className="li">
                    <div className="g">
                      <b>{x.title}</b>
                      <span className={x.cls}>{x.st}</span>
                    </div>
                    <span className="num amt">{x.a}</span>
                    <button className="b2" onClick={x.pay}>
                      تسجيل
                    </button>
                  </div>
                </Fragment>
              ))}
            </section>
          </>
        )}
      </div>
      <div className="sec" style={{ gap: '28px' }}>
        <section className="sec">
          <h2>الذمم</h2>
          <div className="stats">
            <button onClick={v.toDebts}>
              <span className="sm mut">مستحق لي</span>
              <b className="num pos">{v.due}</b>
            </button>
            <button onClick={v.toDebts}>
              <span className="sm mut">مستحق عليّ</span>
              <b className="num neg">{v.owe}</b>
            </button>
          </div>
        </section>
        <section className="sec">
          <h2>الحركة خلال الفترة</h2>
          <div className="seg">
            {v.pers.map((x: any, i: number) => (
              <Fragment key={x.id ?? i}>
                <button aria-pressed={x.on} onClick={x.pick}>
                  {x.name}
                </button>
              </Fragment>
            ))}
          </div>
          {!!v.isCustom && (
            <>
              <div className="two">
                <label className="fld">
                  <span>من</span>
                  <input className="in" type="date" value={v.from} onChange={v.setFrom} />
                </label>
                <label className="fld">
                  <span>إلى</span>
                  <input className="in" type="date" value={v.to} onChange={v.setTo} />
                </label>
              </div>
            </>
          )}
          <div className="two">
            <div className="card rw" style={{ justifyContent: 'flex-start' }}>
              <span className="ic">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v14M6 13l6 6 6-6"></path>
                </svg>
              </span>
              <div className="k">
                <span className="sm mut">الإيرادات</span>
                <b className="num pos">{v.inc}</b>
              </div>
            </div>
            <div className="card rw" style={{ justifyContent: 'flex-start' }}>
              <span className="ic r">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6"></path>
                </svg>
              </span>
              <div className="k">
                <span className="sm mut">المصروفات</span>
                <b className="num neg">{v.exp}</b>
              </div>
            </div>
          </div>
          <div className="stats">
            <div>
              <span className="sm mut">صافي التدفق النقدي</span>
              <b className={v.netCls}>{v.net}</b>
            </div>
            <button onClick={v.toBudget}>
              <span className="sm mut">استهلاك ميزانية الشهر</span>
              <b className="num">{v.used}</b>
              <span className="track" style={{ display: 'block' }}>
                <span style={css(`${v.usedBar};display:block;height:100%`)}></span>
              </span>
            </button>
          </div>
          <div className="pan">
            <div className="r4">
              <div className="k">
                <span className="sm mut">مصروف اليوم</span>
                <b className="num" style={{ fontSize: '17px' }}>
                  {v.dSp}
                </b>
              </div>
              <div className="k">
                <span className="sm mut">مصروف الأسبوع</span>
                <b className="num" style={{ fontSize: '17px' }}>
                  {v.wSp}
                </b>
              </div>
              <div className="k">
                <span className="sm mut">مصروف الشهر</span>
                <b className="num" style={{ fontSize: '17px' }}>
                  {v.mSp}
                </b>
              </div>
              <div className="k">
                <span className="sm mut">الرصيد المتوقع آخر الشهر</span>
                <b className="num" style={{ fontSize: '17px' }}>
                  {v.fcV}
                </b>
              </div>
            </div>
            {!!v.fcReady && (
              <>
                <p className="sm mut">
                  التوقع يفترض صرفاً يومياً <span className="num">{v.fcA}</span> كمعدلك هذا الشهر.
                </p>
              </>
            )}
            {!!v.noFc && (
              <>
                <p className="sm mut">التوقع الآن يطرح الالتزامات فقط. بعد 3 أيام من الاستخدام يدخل معدل صرفك اليومي.</p>
              </>
            )}
            {!!v.hasExpd && (
              <>
                <p className="sm mut">
                  لو وصل الدخل المتوقع هذا الشهر ({v.expN}) يصبح <span className="num">{v.fcE}</span>.
                </p>
              </>
            )}
          </div>
        </section>
        {!!v.noTx && (
          <>
            <div className="pan">
              <b>الرسوم البيانية تبدأ مع أول عملية</b>
              <p className="mut">توزيع المصاريف، حركة الرصيد، والمقارنة بالشهر السابق تُرسم من عملياتك فقط.</p>
            </div>
          </>
        )}
        {!!v.hasTx && (
          <>
            <div className="g2 sec" style={{ gap: '28px' }}>
              <section className="sec card">
                <h2>أين ذهبت المصاريف</h2>
                {!!v.hasSeg && (
                  <>
                    <div className="stack">
                      {v.segs.map((x: any, i: number) => (
                        <Fragment key={x.id ?? i}>
                          <button style={css(x.bar)} aria-label={x.name} aria-pressed={x.on} onClick={x.pick}></button>
                        </Fragment>
                      ))}
                    </div>
                    <div>
                      {v.segs.map((x: any, i: number) => (
                        <Fragment key={x.id ?? i}>
                          <button className="leg" aria-pressed={x.on} onClick={x.pick}>
                            <span className="dot" style={css(x.dot)}></span>
                            <span className="g">{x.name}</span>
                            <span className="num sm mut">{x.pct}</span>
                            <span className="num amt">{x.v}</span>
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </>
                )}
                {!!v.hasDet && (
                  <>
                    <p className="pan sm">{v.segDet}</p>
                  </>
                )}
                {!!v.noSeg && (
                  <>
                    <p className="pan mut">لا توجد مصروفات في هذه الفترة.</p>
                  </>
                )}
              </section>
              <section className="sec card">
                <h2>الإيرادات مقابل المصروفات</h2>
                <div className="rw sm mut" style={{ justifyContent: 'flex-start' }}>
                  <span className="dot" style={{ background: 'var(--em)' }}></span>إيرادات
                  <span className="dot" style={{ background: 'var(--red)' }}></span>مصروفات
                </div>
                {v.bars.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <div
                      style={{ display: 'grid', gridTemplateColumns: '82px 1fr 72px', gap: '4px 10px', alignItems: 'center' }}
                      className="sm"
                    >
                      <span style={{ gridRow: 'span 2' }}>{x.name}</span>
                      <div className="bar" style={css(`${x.iw};background:var(--em)`)}></div>
                      <span className="num pos">{x.i}</span>
                      <div className="bar" style={css(`${x.ew};background:var(--red)`)}></div>
                      <span className="num neg">{x.e}</span>
                    </div>
                  </Fragment>
                ))}
              </section>
            </div>
            <section className="sec card">
              <div className="rw">
                <h2>حركة الرصيد</h2>
                <p>
                  <span className="sm mut">{v.line.day}</span> <b className="num">{v.line.v}</b>
                </p>
              </div>
              <div className="ch">
                <svg viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label="حركة الرصيد الكلي خلال الفترة">
                  <path d={v.line.area} fill="var(--teal)" fillOpacity="0.12"></path>
                  <path d={v.line.path} fill="none" stroke="var(--teal)" strokeWidth="2.5" vectorEffect="non-scaling-stroke"></path>
                </svg>
                <span className="pin" style={css(v.line.pin)}></span>
              </div>
              <input type="range" min="0" max={v.line.max} value={v.line.k} onChange={v.setScrub} aria-label="اختر يوماً لمعرفة رصيده" />
              <div className="rw sm mut">
                <span>{v.line.a}</span>
                <span>اسحب لمعرفة رصيد أي يوم</span>
                <span>{v.line.b}</span>
              </div>
            </section>
            <div className="g2 sec" style={{ gap: '28px' }}>
              <section className="sec card">
                <h2>هذا الشهر مقابل السابق</h2>
                {!!v.noCmp && (
                  <>
                    <p className="pan sm">تظهر المقارنة بعد تسجيل راتب جديد يبدأ شهراً مالياً ثانياً.</p>
                  </>
                )}
                {!!v.cmpOk && (
                  <>
                    <p className="sm">
                      <span className="tag warn">الشهر غير مكتمل</span> نقارن أول {v.cmpN} من أيام كل شهر
                    </p>
                    <div className="rw">
                      <span>فرق المصروفات</span>
                      <b className={v.cmp.dcls}>{v.cmp.d}</b>
                    </div>
                    <p className="sm mut">{v.cmp.pct} عن نفس الفترة</p>
                    <div className="rw">
                      <span>الفرق بدون الفواتير</span>
                      <b className={v.cmp.fxc}>{v.cmp.fx}</b>
                    </div>
                    {v.cmp.cats.map((x: any, i: number) => (
                      <Fragment key={x.id ?? i}>
                        <div className="sm">
                          <div className="rw">
                            <span>{x.name}</span>
                            <span className="num">
                              {x.a} <span className="mut">/ {x.b}</span>
                            </span>
                          </div>
                          <div className="bar" style={css(`${x.aw};background:var(--em);height:8px;margin-bottom:3px`)}></div>
                          <div className="bar" style={css(`${x.bw};background:var(--c6);height:8px`)}></div>
                        </div>
                      </Fragment>
                    ))}
                    <div className="rw sm mut" style={{ justifyContent: 'flex-start' }}>
                      <span className="dot" style={{ background: 'var(--em)' }}></span>هذا الشهر
                      <span className="dot" style={{ background: 'var(--c6)' }}></span>السابق
                    </div>
                  </>
                )}
              </section>
              <section className="sec card">
                <h2>الأكثر استهلاكاً لمخصصه</h2>
                {v.topUse.map((x: any, i: number) => (
                  <Fragment key={x.id ?? i}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div className="rw">
                        <span>{x.name}</span>
                        <span className="num amt">{x.pct}</span>
                      </div>
                      <div className="track">
                        <div style={css(x.bar)}></div>
                      </div>
                      <span className={`sm ${x.lcls}`}>{x.left}</span>
                    </div>
                  </Fragment>
                ))}
                {!!v.noUse && (
                  <>
                    <p className="pan sm">حدّد مبلغاً شهرياً لكل تصنيف في الميزانية ليظهر استهلاكه هنا.</p>
                  </>
                )}
                <button className="link" onClick={v.toBudget}>
                  فتح الميزانية
                </button>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  </>
);
