'use client';

import type { ReactNode } from 'react';

export function PosterLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} className="poster" onClick={(event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const artwork = event.currentTarget.querySelector<HTMLElement>('.poster-art');
    if (artwork && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      artwork.style.viewTransitionName = 'selected-artwork';
    }
  }}>{children}</a>;
}
