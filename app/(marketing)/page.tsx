import { brand } from '../../lib/brand';

export default function LandingPage() {
  return (
    <section className="landing container-width" aria-labelledby="landing-title">
      <h1 id="landing-title">{brand}</h1>
      <p>Collect the movies, anime and series that stay with you.</p>
    </section>
  );
}
