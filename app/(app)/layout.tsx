import Link from 'next/link';
import type { ReactNode } from 'react';
import { requireProfile } from '@/lib/supabase/server';
import { SearchPalette } from '@/components/search-palette';

export const metadata = { robots: { index: false, follow: false } };

export default async function CollectionLayout({ children }: { children: ReactNode }) {
  await requireProfile();
  return <div className="collection-layout">
    <SearchPalette />
    <nav className="collection-nav" aria-label="Collection">
      <Link href="/home">Home</Link><Link href="/search">Search</Link><Link href="/library">Library</Link><Link href="/lists">Shelves</Link><Link href="/stats">Stats</Link><Link href="/settings">Settings</Link>
    </nav>
    {children}
  </div>;
}
