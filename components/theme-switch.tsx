'use client';

import { Sun, Moon } from 'lucide-react';

export function ThemeSwitch() {
  function toggle() {
    const update = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      document.cookie = 'biblibox_theme=' + next + '; Path=/; Max-Age=31536000; SameSite=Lax';
    };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(update);
    } else {
      update();
    }
  }
  return <button type="button" className="cinema-theme" aria-label="Switch light or dark theme" onClick={toggle}>
    <Sun size={18} aria-hidden /><Moon size={18} aria-hidden />
  </button>;
}
