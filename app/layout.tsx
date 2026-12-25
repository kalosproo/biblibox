import { AmbientMotion } from '@/components/ambient-motion';
import type { Metadata } from 'next';
import { Wordmark } from '@/components/wordmark';
import Link from 'next/link';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { brand } from '../lib/brand';
import { Attribution } from '@/components/attribution';
import { ServiceWorker } from '@/components/service-worker';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/poppins/latin-800.css';
import './globals.css';
import './cinema.css';
import './glass.css';
import './movies.css';
import './title-details.css';
import './entry-editor.css';

export const metadata: Metadata = {
  title: { default: brand, template: `%s | ${brand}` },
  openGraph:{ title:brand, description:"Every story you’ve watched. One place.", type:'website' },
  description: 'Keep a collection of the movies, anime and series you watch.',
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  return (
    <html lang="en" data-theme="dark">
      <body>
        <ServiceWorker /><AmbientMotion />
        <a className="sr-only focus:not-sr-only" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="container-width header-inner">
            <Wordmark />
            <Link className="header-library" href="/library">My library</Link>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer"><div className="container-width">
          <nav className="form-links" aria-label="Site information"><Link href="/">{brand}</Link><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
          <Attribution />
          <a className="creator-credit" href="https://muttukururahul.vercel.app/" target="_blank" rel="noopener noreferrer">Built by <strong>Kalospro</strong> <span aria-hidden>↗</span></a>
        </div></footer>
      </body>
    </html>
  );
}
