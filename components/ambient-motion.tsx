'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { animate, stagger } from 'animejs';

export function AmbientMotion() {
  const path = usePathname();
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const targets = document.querySelectorAll(
      '.journal-intro > *, .auth-glass > h1, .auth-intro, .page-stack > h1, .catalog-cover > *, .settings-room > h1, .title-heading > div',
    );
    const reveal = !reduced.matches && targets.length ? animate(Array.from(targets), {
      y: [5,0], opacity: [.92,1], duration: 235, delay: stagger(28), ease: 'outCubic',
    }) : null;

    const pulses = new Map<Element, ReturnType<typeof animate>>();
    function tap(event: MouseEvent) {
      if (reduced.matches || !(event.target instanceof Element)) return;
      const icon = event.target.closest('button,a,summary')?.querySelector('svg');
      if (!icon || icon.closest('.studio-brand') || icon.closest('[disabled]')) return;
      pulses.get(icon)?.revert();
      pulses.set(icon, animate(icon, {
        scale: [.8,1], duration: 245, ease: 'outBack',
        onComplete: () => { pulses.get(icon)?.revert(); pulses.delete(icon); },
      }));
    }
    function reset() {
      reveal?.revert();
      pulses.forEach(animation => animation.revert());
      pulses.clear();
    }
    document.addEventListener('click', tap, true);
    reduced.addEventListener('change',reset);
    return () => {
      document.removeEventListener('click',tap,true);
      reduced.removeEventListener('change',reset);
      reset();
    };
  }, [path]);
  return null;
}
