'use client';

import { useEffect, useRef } from 'react';

export function Projector({ frame }: { frame: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const advance = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const media = matchMedia('(min-width: 800px) and (prefers-reduced-motion: no-preference)');
    let release: (() => void) | undefined;
    let generation = 0;
    function reset() {
      generation++;
      release?.();
      release = advance.current = undefined;
    }
    function sync() {
      reset();
      if (!media.matches) return;
      const request = generation;
      import('@/lib/reel-timeline').then(({ mountReel }) => {
        if (generation !== request || !target?.isConnected) return;
        const model = mountReel(target);
        release = model?.dispose;
        advance.current = model?.cue;
      }).catch(() => {
        // A blocked WebGL context or failed optional chunk leaves the still intact.
        if (generation === request) reset();
      });
    }
    sync();
    media.addEventListener('change', sync);
    target.addEventListener('webglcontextlost', reset);
    return () => {
      media.removeEventListener('change', sync);
      target.removeEventListener('webglcontextlost', reset);
      reset();
    };
  }, []);

  useEffect(() => { advance.current?.(); }, [frame]);

  return <div className="reel-crop" aria-hidden="true">
    <div className="projector"><canvas ref={canvas} /></div>
  </div>;
}
