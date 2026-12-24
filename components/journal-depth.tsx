'use client';

import { motion, useReducedMotion, useSpring } from 'motion/react';
import type { ReactNode } from 'react';

const spring = { stiffness: 155, damping: 23, mass: .7 };

/** One spring pair per scene. Touch gestures always belong to the page. */
export function JournalDepth({ children, className }: { children: ReactNode; className: string }) {
  const reduced = useReducedMotion();
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  function settle() {
    rotateX.set(0);
    rotateY.set(0);
  }
  return <div className={'depth-stage ' + className} aria-hidden="true"
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return;
      const rect = event.currentTarget.getBoundingClientRect();
      rotateX.set((.5 - (event.clientY - rect.top) / rect.height) * 12);
      rotateY.set(((event.clientX - rect.left) / rect.width - .5) * 18);
    }}
    onPointerLeave={settle} onPointerCancel={settle}>
    <motion.div className="depth-object" style={reduced ? {} : { rotateX, rotateY }}>
      {children}
    </motion.div>
  </div>;
}
