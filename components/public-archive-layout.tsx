import type { ReactNode } from 'react';
import { serverClient } from '@/lib/supabase/server';
import { ArchiveShell } from './archive-shell';

// Public pages stay shareable. Navigation belongs to the viewer, never the profile being viewed.
export default async function PublicArchiveLayout({ children }: { children: ReactNode }) {
  const db = await serverClient();
  const session = await db?.auth.getClaims();
  const viewer = session?.data?.claims.sub;
  if (!db || !viewer) return <ArchiveShell preview>{children}</ArchiveShell>;

  const { data } = await db.from('profiles').select('display_name,username').eq('id',viewer).maybeSingle();
  return <ArchiveShell profileName={data?.display_name ?? data?.username}>{children}</ArchiveShell>;
}
