import { Fragment } from 'react';
import type { V } from '../css';

export const More = ({ v }: V) => (
  <>
    <div className="card flush">
      {v.menu.map((x: any, i: number) => (
        <Fragment key={x.id ?? i}>
          <button className="li" style={{ minHeight: '72px' }} onClick={x.pick}>
            <span className="ic">
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d={x.ic}></path>
              </svg>
            </span>
            <span className="g">
              <b>{x.name}</b>
              <span className="sm mut">{x.x}</span>
            </span>
            <svg className="i mut" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7"></path>
            </svg>
          </button>
        </Fragment>
      ))}
    </div>
  </>
);
