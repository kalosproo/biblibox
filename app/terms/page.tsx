import { brand } from '@/lib/brand';

export const metadata = { title: 'Terms' };

export default function Terms() {
  return <article className="container-width page-stack prose-copy">
    <h1>Terms</h1>
    <section><h2>Using {brand}</h2><p>Use this service to keep and share a personal watch collection. Keep access to your account secure and use an email address you control.</p></section>
    <section><h2>What you post</h2><p>Post reviews, bios and images you have permission to share. Avoid harassment, impersonation, spam and unlawful content. Use the spoiler setting for reviews that reveal the plot. You can report a profile from its public page.</p></section>
    <section><h2>Titles and artwork</h2><p>Title information and artwork come from external providers and can change. The application may remove unavailable titles or moderate public profiles. You can export or delete your own data in Settings.</p></section>
  </article>;
}
