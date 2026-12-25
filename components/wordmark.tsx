import Link from 'next/link';

export function Wordmark() {
  return <Link className="studio-brand" href="/" aria-label="7Movies by Biblibox">
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d="M4 15h32v16a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm7 4v12h3V19zm7 0v12h3V19zm6 1 3 11 3-1-3-11z"/>
      <path d="M4 13 3 9a3 3 0 0 1 2.4-3.5L11 4.3l5 6.2zm15-3-5-6.3 7-1.4 5 6.2zm10-2.1-5-6.2L29 .6a3 3 0 0 1 3.6 2.3l.9 4z"/>
    </svg>
    <span><b>7</b>Movies</span>
  </Link>;
}
