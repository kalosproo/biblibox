import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { brand } from '../lib/brand';
import { Attribution } from '@/components/attribution';
import { ServiceWorker } from '@/components/service-worker';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';

export const metadata: Metadata = {
  title: { default: brand, template: `%s | ${brand}` },
  description: 'Keep a collection of the movies, anime and series you watch.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ServiceWorker />
        <a className="sr-only focus:not-sr-only" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="container-width"><Link className="font-semibold" href="/">{brand}</Link></div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer"><div className="container-width">{brand}<Attribution /></div></footer>
      </body>
    </html>
  );
}
