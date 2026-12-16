'use client';
export function ThemeSwitch() {
  function toggle() {
    const next=document.documentElement.dataset.theme==='light'?'dark':'light';
    document.documentElement.dataset.theme=next;
    document.cookie='biblibox_theme='+next+'; Path=/; Max-Age=31536000; SameSite=Lax';
  }
  return <button type="button" className="cinema-theme" aria-label="Switch light or dark theme" onClick={toggle}><span aria-hidden>☼</span><span aria-hidden>☾</span></button>;
}
