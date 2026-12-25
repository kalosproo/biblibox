import { PasswordField } from './password-field';
import { SubmitButton } from './submit-button';
import Link from 'next/link';
import { authenticate } from '@/app/(auth)/actions';
import { GoogleSignIn } from './google-sign-in';
import { X } from 'lucide-react';

const messages: Record<string, string> = {
  invalid: 'Check your details and try again.',
  failed: 'The request could not be completed. Check your details and try again.',
  configuration: 'Account services still need to be configured.',
  limited: 'Too many attempts. Try again in 15 minutes.',
  'confirm-email': 'Open the confirmation link in your email before signing in.',
  sent: 'If the email address can receive a link, check your inbox and your spam or junk folder.',
  link: 'This link is invalid or has expired. Request a new one.',
};

export function AuthForm({ mode, notice }: { mode: 'login' | 'signup' | 'recover' | 'update'; notice?: string }) {
  const titles = { login: 'Welcome back', signup: 'Start your collection', recover: 'Reset your password', update: 'Choose a new password' };
  const buttons = { login: 'Sign in', signup: 'Create account', recover: 'Send reset link', update: 'Save password' };
  const social = mode === 'signup' || mode === 'login';

  return (
    <div className="journal-access">

    <section className="form-page auth-glass">
      <Link className="close-access" href="/" aria-label="Close and go home"><X size={18}/></Link>
      <div className="access-brand" aria-hidden><b>7</b>7Movies</div>
      <h1>{titles[mode]}</h1>
      <p className="auth-intro">{mode === 'login' ? 'Your library and watch history, on every device.' : mode === 'signup' ? 'Make a home for everything you love watching.' : 'We’ll help you get back to your collection.'}</p>
      {social && <nav className="account-tabs" aria-label="Account options">
        <Link href="/login" aria-current={mode==='login'?'page':undefined}>Sign in</Link>
        <Link href="/signup" aria-current={mode==='signup'?'page':undefined}>Register</Link>
      </nav>}
      {mode === 'signup' && !notice && <p>After signing up, check your inbox and spam folder for your confirmation link.</p>}
      {notice && messages[notice] && <p className="feedback-panel" role={['sent','confirm-email'].includes(notice) ? 'status' : 'alert'}>{messages[notice]}</p>}

      <form action={authenticate} className="form-stack">
        <input type="hidden" name="mode" value={mode} />
        {mode !== 'update' && <label>Email<input type="email" name="email" autoComplete="email" required /></label>}
        {mode !== 'recover' && <PasswordField creating={mode !== 'login'} />}
        <SubmitButton label={buttons[mode]} pendingLabel={{login:"Signing in…",signup:"Creating account…",recover:"Requesting link…",update:"Saving password…"}[mode]}/>
      </form>
      {social && <GoogleSignIn />}
      {mode === 'login' && <Link className="access-link" href="/reset-password">Forgot password?</Link>}
      {!social && <Link className="access-link" href="/login">Return to sign in</Link>}
    </section>
    </div>
  );
}
