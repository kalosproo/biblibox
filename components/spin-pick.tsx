'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Shuffle } from 'lucide-react';
import { Poster } from './poster';
import type { TitleSummary } from '@/lib/providers/types';

export function SpinPick({ titles, initialIndex }: { titles: TitleSummary[]; initialIndex: number }) {
  const [index, setIndex] = useState(initialIndex);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  if (!titles.length) return null;
  function pick() {
    setSpinning(true);
    const random = crypto.getRandomValues(new Uint32Array(1))[0];
    const next = titles.length > 1 ? (index + 1 + random % (titles.length - 1)) % titles.length : index;
    timer.current = setTimeout(() => { setIndex(next); setSpinning(false); }, reduced ? 150 : 600);
  }
  return <section className="glass-panel spin-pick" aria-labelledby="pick-heading">
    <div><h2 id="pick-heading">From your watchlist</h2>
      <p>{titles.length} {titles.length === 1 ? 'title ready to explore' : 'possibilities for your next watch'}</p>
      <button className="button" type="button" disabled={spinning || titles.length < 2} onClick={pick}>
        <Shuffle size={18} aria-hidden /> {spinning ? 'Choosing…' : 'Spin to pick'}
      </button>
      <p role="status">{spinning ? 'Choosing from your watchlist' : 'Your pick · ' + titles[index].name}</p>
    </div>
    <motion.div className="spin-poster" animate={{ opacity: spinning ? .35 : 1, rotateY: reduced ? 0 : spinning ? 18 : 0 }}
      transition={{ duration: .25 }}><Poster title={titles[index]} /></motion.div>
  </section>;
}
