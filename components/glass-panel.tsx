'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

export function GlassPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return <motion.section className={'glass-panel ' + className}
    initial={{ opacity: 0, y: reduced ? 0 : 12 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: .1 }}
    transition={{ duration: .4, ease: [.2, .8, .2, 1] }}>
    {children}
  </motion.section>;
}
