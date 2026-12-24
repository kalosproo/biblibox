'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

export function Stat({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [count, setCount] = useState(value);
  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate(0, value, { duration: .6, onUpdate: number => setCount(Math.round(number)) });
    return () => controls.stop();
  }, [visible, reduced, value]);
  return <div className="glass-panel stat-tile"><span ref={ref} aria-hidden>{count}</span><span className="sr-only">{value}</span><p>{label}</p></div>;
}

export function CalendarDay({ date, count }: { date: string; count: number }) {
  const label = new Date(date + 'T00:00:00Z').toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' }) + ' · ' + count + ' completed';
  return <Tooltip.Provider delayDuration={150}><Tooltip.Root>
    <Tooltip.Trigger asChild><time tabIndex={count ? 0 : -1} dateTime={date} data-active={count > 0}><span className="sr-only">{label}</span></time></Tooltip.Trigger>
    <Tooltip.Portal><Tooltip.Content className="glass-tooltip" sideOffset={6}>{label}<Tooltip.Arrow /></Tooltip.Content></Tooltip.Portal>
  </Tooltip.Root></Tooltip.Provider>;
}

export function GoalRing({ count, target }: { count: number; target: number }) {
  const progress = Math.min(100, count / target * 100);
  return <div className="goal-ring" role="img" aria-label={count + ' of ' + target + ' titles completed this month'}
    style={{ background: 'conic-gradient(var(--brand-red) ' + progress + '%, var(--surface-2) 0)' }}>
    <span>{count}/{target}</span>
  </div>;
}
