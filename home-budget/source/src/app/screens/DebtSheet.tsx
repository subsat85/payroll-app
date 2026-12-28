import { Fragment } from 'react';
import type { V } from '../css';

export const DebtSheet = ({ v }: V) => (
  <>
    <div className="rw">
      <h2>{v.dd.who}</h2>
      <button className="ib" aria-label="إغلاق" onClick={v.close}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
    </div>
    <div>
      <p className="mut">المتبقي</p>
      <p className="num" style={{ fontSize: '38px', fontWeight: '600', lineHeight: '1.3' }}>
        {v.dd.left}
      </p>
      <span className={v.dd.cls}>{v.dd.st}</span>
    </div>
    <div>
      <div className="li rw">
        <span className="mut">المبلغ الأصلي</span>
        <span className="num amt">{v.dd.orig}</span>
      </div>
      <div className="li rw">
        <span className="mut">النوع</span>
        <span>{v.dd.org}</span>
      </div>
      <div className="li rw">
        <span className="mut">تاريخ التسجيل</span>
        <span>{v.dd.made}</span>
      </div>
      <div className="li rw">
        <span className="mut">الموعد</span>
        <span>{v.dd.due}</span>
      </div>
      <div className="li rw">
        <span className="mut">الملاحظة</span>
        <span>{v.dd.note}</span>
      </div>
    </div>
    {!!v.confirm && (
      <>
        <p className="err sm">{v.dd.delNote}</p>
      </>
    )}
    <div>
      <h2>سجل الدفعات</h2>
      {v.dd.pays.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <div className="li rw">
            <span>{x.d}</span>
            <span className="num amt">{x.v}</span>
          </div>
        </Fragment>
      ))}
      {!!v.dd.none && (
        <>
          <p className="mut">لم تُسجَّل أي دفعة بعد.</p>
        </>
      )}
    </div>
    <div className="foot">
      {!!v.dd.can && (
        <>
          <button className="btn" onClick={v.dd.pay}>
            {v.dd.act}
          </button>
        </>
      )}
      <button className="b2" style={{ flex: '1', minHeight: '48px' }} onClick={v.dd.edit}>
        تعديل
      </button>
      <button className="b2 bred" style={{ flex: '1', minHeight: '48px' }} onClick={v.dd.del}>
        {v.delT}
      </button>
    </div>
  </>
);
