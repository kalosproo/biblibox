import type { Metadata } from 'next';
import Link from 'next/link';
import { authenticate } from '@/app/(auth)/actions';
import { deleteAccount } from '@/app/profile-actions';
import { ProfileForm } from '@/components/profile-form';
import { requireProfile } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Settings', robots: { index: false, follow: false } };

export default async function Settings({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { profile } = await requireProfile();
  return (
    <section className="settings-room">
      <h1>Settings</h1>
      <nav aria-label="Settings sections"><a href="#profile-settings">Profile</a><a href="#collection-data">Collection data</a><a href="#delete-heading">Danger zone</a></nav><section id="profile-settings"><h2>Profile</h2><ProfileForm profile={profile} context="settings" notice={(await searchParams).notice} /></section>
      <section className="form-stack" aria-labelledby="collection-data">
        <h2 id="collection-data">Collection data</h2>
        <div className="form-links"><Link className="button secondary" href="/settings/import">Import CSV</Link>
          <a className="button secondary" href="/api/export?format=json">Export JSON</a>
          <a className="button secondary" href="/api/export?format=csv">Export CSV</a></div>
      </section>
      <form action={authenticate}><button className="button secondary" name="mode" value="logout">Sign out</button></form>
      <section className="form-stack" aria-labelledby="delete-heading">
        <h2 id="delete-heading">Delete your account</h2>
        <p>This permanently removes your profile, watch history and shelves.</p>
        <form action={deleteAccount} className="form-stack">
          <label>Type DELETE to confirm<input name="confirmation" required autoComplete="off" /></label>
          <button className="button secondary" type="submit">Delete account</button>
        </form>
      </section>
    </section>
  );
}
