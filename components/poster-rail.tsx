import type { ReactNode } from 'react';

export function PosterRail({ heading, children }: { heading: string; children: ReactNode }) {
  return <section className="shelf"><h2>{heading}</h2><div className="poster-rail">{children}</div></section>;
}
