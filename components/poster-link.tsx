'use client';

import { motion, useReducedMotion, useSpring } from 'motion/react';
import type { ReactNode } from 'react';

export function PosterLink({ href, children }: { href: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 240, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 240, damping: 24 });
  return <motion.a href={href} className="poster"
    style={{ rotateX, rotateY }}
    whileTap={reduced ? undefined : { scale: .98 }}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return;
      const bounds = event.currentTarget.getBoundingClientRect();
      rotateY.set(((event.clientX - bounds.left) / bounds.width - .5) * 7);
      rotateX.set(-((event.clientY - bounds.top) / bounds.height - .5) * 7);
      event.currentTarget.style.setProperty('--sheen-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%');
    }}
    onPointerLeave={() => { rotateX.set(0); rotateY.set(0); }}
    onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const artwork = event.currentTarget.querySelector<HTMLElement>('.poster-art');
      if (artwork && !reduced) artwork.style.viewTransitionName = 'selected-artwork';
    }}>{children}</motion.a>;
}
