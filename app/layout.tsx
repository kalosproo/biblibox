import { AmbientMotion } from '@/components/ambient-motion';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import libraryIcon from './icon.png';
import { cookies } from 'next/headers';
import { ThemeSwitch } from '@/components/theme-switch';
import { connection } from 'next/server';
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
  openGraph:{ title:brand, description:"Every story you’ve watched. One place.", type:'website' },
  description: 'Keep a collection of the movies, anime and series you watch.',
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  const preference = (await cookies()).get('biblibox_theme')?.value;
  return (
    <html lang="en" data-theme={preference === 'light' || preference === 'dark' ? preference : 'system'}>
      <body>
        <ServiceWorker /><AmbientMotion />
        <a className="sr-only focus:not-sr-only" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="container-width header-inner">
            <Link className="wordmark" href="/"><Image src={libraryIcon} alt="" width={34} height={34} />{brand}</Link>
            <ThemeSwitch /><Link className="header-library" href="/library">My library</Link>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer"><div className="container-width">
          <nav className="form-links" aria-label="Site information"><Link href="/">{brand}</Link><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
          <Attribution />
        </div></footer>
      </body>
    </html>
  );
}
