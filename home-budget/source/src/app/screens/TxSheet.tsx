import type { V } from '../css';

export const TxSheet = ({ v }: V) => (
  <>
    <div className="rw">
      <h2>{v.tx.kind}</h2>
      <button className="ib" aria-label="إغلاق" onClick={v.close}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
    </div>
    <div>
      <p className="mut">{v.tx.title}</p>
      <p className={v.tx.cls} style={{ fontSize: '38px', lineHeight: '1.3' }}>
        {v.tx.amt} <small style={{ fontSize: '15px' }}>JOD</small>
      </p>
    </div>
    <div>
      <div className="li rw">
        <span className="mut">التاريخ</span>
        <span>{v.tx.date}</span>
      </div>
      <div className="li rw">
        <span className="mut">أثرها على رصيدك</span>
        <span className="num amt">{v.tx.eff}</span>
      </div>
      <div className="li rw">
        <span className="mut">أثرها على التقارير</span>
        <span>{v.tx.rep}</span>
      </div>
      <div className="li rw">
        <span className="mut">الملاحظة</span>
        <span>{v.tx.note}</span>
      </div>
      <div className="li rw">
        <span className="mut">أُنشئت</span>
        <span className="num sm">{v.tx.made}</span>
      </div>
      <div className="li rw">
        <span className="mut">آخر تعديل</span>
        <span className="num sm">{v.tx.edited}</span>
      </div>
    </div>
    <div className="foot">
      {!!v.tx.canEdit && (
        <>
          <button className="btn" onClick={v.tx.edit}>
            تعديل
          </button>
        </>
      )}
      <button className="b2 bred" style={{ flex: '1', minHeight: '48px' }} onClick={v.tx.del}>
        {v.delT}
      </button>
    </div>
  </>
);
