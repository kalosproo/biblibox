import { brand } from '@/lib/brand';

export const metadata = { title: 'Privacy' };

export default function Privacy() {
  return <article className="container-width page-stack prose-copy">
    <h1>Privacy</h1>
    <section><h2>Optional playback</h2><p>Opening the external player sends your IP address, the Biblibox site origin, title ID and any selected episode to Vidrift. The provider may use its own storage and external video sources. Biblibox keeps the resume point in this browser tab, separate from your journal. Closing the tab clears that session storage.</p></section>
    <section><h2>What we store</h2><p>{brand} stores account information, your chosen profile details, and the titles, ratings, reviews, progress and shelves you add. Supabase provides authentication, database hosting and avatar storage. Google receives the information needed to sign you in when you choose Google sign-in.</p></section>
    <section><h2>What others can see</h2><p>Public profiles can be viewed without an account. Public shelves, reviews, watch activity and statistics may appear on your profile or in share cards. Private profiles, private shelves and private entries are excluded from public pages and newly generated cards. Copies already saved or shared elsewhere may still exist. Avatar files use public image URLs and can be viewed by someone who already has the URL.</p></section>
    <section><h2>Search and security</h2><p>Search terms are sent to our title data provider to find matching titles. We use session cookies for sign-in and short-lived request counters to limit abuse. Reports store the reporter, reported profile and reason for moderation.</p></section>
    <section><h2>Your data</h2><p>Use Settings to change your profile visibility, export your data, or delete your account and collection.</p></section>
  </article>;
}
