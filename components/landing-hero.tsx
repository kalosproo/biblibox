'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import { brand } from '@/lib/brand';

const slides = [
  { name: 'Dune: Part Two', image: '/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg', color: '#502d20' },
  { name: 'Interstellar', image: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg', color: '#202d3b' },
  { name: 'Blade Runner 2049', image: '/ilRyazdMJwN05exqhwK4tMKBYZs.jpg', color: '#512b18' },
];

export function LandingHero() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) return;
    const timer = setInterval(() => setActive((value) => (value + 1) % slides.length), 20000);
    return () => clearInterval(timer);
  }, [reduced, paused]);

  return <MotionConfig reducedMotion="user">
    <section className="theatre-hero" aria-labelledby="landing-title" style={{ backgroundColor: slides[active].color }}>
      <div className="theatre-art" aria-hidden="true">
        {slides.map((slide, index) => (active === index || index === 0) &&
          <motion.div key={slide.name} className={paused ? 'theatre-frame paused' : 'theatre-frame'}
            initial={index === 0 ? false : { opacity: 0 }} animate={{ opacity: index === active ? 1 : 0 }} transition={{ duration: reduced ? 0 : .4 }}>
            <Image alt="" src={`https://image.tmdb.org/t/p/w1280${slide.image}`} fill preload={index === 0} sizes="100vw" />
          </motion.div>
        )}
      </div>
      <div className="container-width landing">
        <h1 id="landing-title">{brand}</h1>
        <p>Collect the movies, anime and series that stay with you.</p>
        <div className="form-links"><Link className="button" href="/signup">Start your collection</Link><Link className="button secondary" href="/login">Sign in</Link></div>
      </div>
      <div className="container-width theatre-controls">
        <span className="credits">{slides[active].name}</span>
        <button className="button secondary" type="button" onClick={() => { setPaused(true); setActive((value) => (value + 1) % slides.length); }}>Next backdrop</button>
        {!reduced && <button className="button secondary" type="button" onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>}
      </div>
    </section>
  </MotionConfig>;
}

