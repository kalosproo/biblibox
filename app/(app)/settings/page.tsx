import type { Metadata } from 'next';
import Image from 'next/image';
import { Download, LogOut, Upload, Trash2, Globe, Lock, UserRound, HardDrive, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { authenticate } from '@/app/(auth)/actions';
import { deleteAccount } from '@/app/profile-actions';
import { ProfileForm } from '@/components/profile-form';
import { requireProfile } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Settings', robots: { index: false, follow: false } };

export default async function Settings({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { db, profile } = await requireProfile();
  const avatar = profile.avatar_path?.startsWith(profile.id + '/')
    ? db.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl : null;
  const shared = profile.is_public && !profile.is_hidden;
  return (
    <section className="settings-room">
      <h1>Settings</h1>
      <nav aria-label="Settings sections">
        <a href="#profile-settings"><UserRound size={17} aria-hidden />Profile</a>
        <a href="#collection-data"><HardDrive size={17} aria-hidden />Data</a>
        <a href="#account-actions"><ShieldAlert size={17} aria-hidden />Account</a>
      </nav>
      <section id="profile-settings">
        <header className="identity-card">
          {avatar ? <Image className="profile-avatar" src={avatar} alt="" width={72} height={72} unoptimized /> :
            <span aria-hidden className="profile-initial">{(profile.display_name || profile.username || 'B').trim().charAt(0).toUpperCase()}</span>}
          <div><h2>{profile.display_name || profile.username}</h2><p>@{profile.username}</p></div>
          {shared ? <Link href={'/u/' + profile.username}><Globe size={16} aria-hidden />View public profile</Link> :
            <span><Lock size={15} aria-hidden />Private profile</span>}
        </header>
        <ProfileForm profile={profile} context="settings" notice={(await searchParams).notice} />
      </section>
      <section className="form-stack" aria-labelledby="collection-data">
        <h2 id="collection-data">Collection data</h2>
        <p>Import your watch history or save a copy of your library.</p>
        <div className="form-links"><Link className="button secondary" href="/settings/import"><Upload size={16} aria-hidden />Import CSV</Link>
          <a className="button secondary" href="/api/export?format=json"><Download size={16} aria-hidden />Export JSON</a>
          <a className="button secondary" href="/api/export?format=csv"><Download size={16} aria-hidden />Export CSV</a></div>
      </section>
      <form id="account-actions" action={authenticate}><button className="button secondary" name="mode" value="logout"><LogOut size={17} aria-hidden />Sign out</button></form>
      <section className="form-stack" aria-labelledby="delete-heading">
        <h2 id="delete-heading">Delete your account</h2>
        <p>This permanently removes your profile, watch history and shelves.</p>
        <form action={deleteAccount} className="form-stack">
          <label>Type DELETE to confirm<input name="confirmation" required autoComplete="off" /></label>
          <button className="button secondary" type="submit"><Trash2 size={16} aria-hidden />Delete account</button>
        </form>
      </section>
    </section>
  );
}
