import type { ReactNode } from 'react';
import { requireProfile } from '@/lib/supabase/server';
import { ArchiveShell } from '@/components/archive-shell';

export const metadata = { robots: { index: false, follow: false } };

export default async function CollectionLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireProfile();
  return <ArchiveShell profileName={profile.display_name ?? profile.username}>
    {children}
  </ArchiveShell>;
}
