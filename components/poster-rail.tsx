'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export function PosterRail({ heading, children }: { heading: string; children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function update() {
      if (!element) return;
      const start = element.scrollLeft < 2;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 2;
      setEdges(previous => previous.start === start && previous.end === end ? previous : { start, end });
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    element.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [children]);

  function step(direction: number) {
    const element = rail.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth * .85 });
  }

  return <section className="shelf">
    <header className="rail-heading">
      <h2>{heading}</h2>
      {!(edges.start && edges.end) && <div>
        <button type="button" aria-label={'Previous titles in ' + heading} aria-controls={id}
          disabled={edges.start} onClick={() => step(-1)}><ArrowLeft aria-hidden size={18} /></button>
        <button type="button" aria-label={'Next titles in ' + heading} aria-controls={id}
          disabled={edges.end} onClick={() => step(1)}><ArrowRight aria-hidden size={18} /></button>
      </div>}
    </header>
    <div ref={rail} id={id} className="poster-rail">{children}</div>
  </section>;
}
