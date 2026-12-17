'use client';

import { useEffect } from 'react';

export function AmbientMotion() {
  useEffect(() => {
    const sync = () => { document.documentElement.dataset.paused = String(document.hidden); };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return null;
}
