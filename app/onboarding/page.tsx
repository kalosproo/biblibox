import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileForm } from '@/components/profile-form';
import { requireUser } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Create your profile', robots: { index: false, follow: false } };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { db, userId } = await requireUser();
  const { data: profile, error } = await db.from('profiles').select('*').eq('id', userId).single();
  if (error) throw new Error('Could not load your profile.');
  if (profile.username) redirect('/home');
  return <section className="form-page"><h1>Create your profile</h1><ProfileForm profile={profile} context="onboarding" notice={(await searchParams).notice} /></section>;
}
