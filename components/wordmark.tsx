import Link from 'next/link';

export function Wordmark() {
  return <Link className="studio-brand" href="/" aria-label="Biblibox">
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="34" height="34" rx="10" fill="currentColor"/>
      <path d="M9 9v18m6-18v18m6-17 6 16" stroke="#1a1919" strokeWidth="3.2" strokeLinecap="round"/>
      <path d="M8 14h8m-8 8h8" stroke="currentColor" strokeWidth="1.6"/>
    </svg>
    <span>Biblibox</span>
  </Link>;
}
