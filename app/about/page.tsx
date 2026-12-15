import type { Metadata } from 'next';
import { Attribution } from '@/components/attribution';

export const metadata: Metadata = { title: 'About' };

export default function About() {
  return <section className="container-width page-stack"><h1>About</h1><Attribution /><p>Title information and artwork are provided by <a href="https://www.themoviedb.org">The Movie Database</a>.</p></section>;
}
