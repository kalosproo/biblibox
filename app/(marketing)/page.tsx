import { brand } from '../../lib/brand';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <section className="landing container-width" aria-labelledby="landing-title">
      <h1 id="landing-title">{brand}</h1>
      <p>Collect the movies, anime and series that stay with you.</p>
      <div className="form-links"><Link className="button" href="/signup">Start your collection</Link><Link className="button secondary" href="/login">Sign in</Link></div>
    </section>
  );
}
