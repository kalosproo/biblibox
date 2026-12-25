import { Check } from 'lucide-react';
import { GlassCheckbox } from '@/components/glass-controls';
import { saveProfile } from '@/app/profile-actions';
import type { Database } from '@/lib/supabase/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

const notices: Record<string, string> = {
  invalid: 'Check your username, display name and avatar.',
  taken: 'That username is taken.',
  failed: 'The change could not be completed. Try again.',
  avatar: 'The avatar could not be uploaded.',
  saved: 'Profile saved.',
  limited: 'Too many changes. Try again in a minute.',
  confirmation: 'Type DELETE to confirm account deletion.',
};

export function ProfileForm({ profile, context, notice }: {
  profile: Profile;
  context: 'onboarding' | 'settings';
  notice?: string;
}) {
  return (
    <form action={saveProfile} className="form-stack profile-fields">
      <input name="context" type="hidden" value={context} />
      {notice && notices[notice] && <p className="feedback-panel" role={notice === "saved" ? "status" : "alert"}>{notices[notice]}</p>}
      <label>Username<input name="username" pattern="[a-zA-Z0-9_]{3,20}" defaultValue={profile.username ?? ''} required /></label>
      <label>Display name<input name="display_name" maxLength={50} defaultValue={profile.display_name ?? ''} required /></label>
      <label>Bio<textarea name="bio" maxLength={280} defaultValue={profile.bio ?? ''} /></label>
      <label>Avatar <small>JPEG, PNG or WebP up to 2 MB</small><input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" /></label>
      <GlassCheckbox label="Public profile" name="is_public" defaultChecked={profile.is_public} />
      <small>When public, your profile and non-private entries can be viewed by others.</small>
      <button className="button" type="submit"><Check size={17} aria-hidden />{context === 'onboarding' ? 'Create your profile' : 'Save profile'}</button>
    </form>
  );
}
