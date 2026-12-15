import Link from 'next/link';

export default function NotFound() {
  return <section className="form-page"><h1>Page unavailable</h1><p>This page may have moved or become private.</p><Link className="button" href="/">Return home</Link></section>;
}
