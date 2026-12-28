import type { CSSProperties } from 'react';

/** The figures and actions a screen shows, built by Controller.view(). */
export interface V {
  v: any;
}

/** "width:40%;background:var(--em)" -> a React style object. */
export function css(text?: string): CSSProperties {
  const o: Record<string, string> = {};
  for (const p of (text ?? '').split(';')) {
    const i = p.indexOf(':');
    if (i > 0)
      o[
        p
          .slice(0, i)
          .trim()
          .replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
      ] = p.slice(i + 1).trim();
  }
  return o as CSSProperties;
}
