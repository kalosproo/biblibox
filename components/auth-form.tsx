import Link from 'next/link';
import { authenticate } from '@/app/(auth)/actions';

const messages: Record<string, string> = {
  invalid: 'Check your details and try again.',
  failed: 'The request could not be completed. Check your details and try again.',
  configuration: 'Account services still need to be configured.',
  limited: 'Too many attempts. Try again in a minute.',
  sent: 'If the email address can receive a link, it will arrive shortly.',
  link: 'This link is invalid or has expired. Request a new one.',
};

export function AuthForm({ mode, notice }: { mode: 'login' | 'signup' | 'recover' | 'update'; notice?: string }) {
  const titles = { login: 'Welcome back', signup: 'Start your collection', recover: 'Reset your password', update: 'Choose a new password' };
  const buttons = { login: 'Sign in', signup: 'Create account', recover: 'Send reset link', update: 'Save password' };
  const social = mode === 'signup' || mode === 'login';

  return (
    <section className="form-page">
      <h1>{titles[mode]}</h1>
      {notice && messages[notice] && <p role="status">{messages[notice]}</p>}
      {social && (
        <form action={authenticate}>
          <button className="button" name="mode" value="google">Continue with Google</button>
        </form>
      )}
      <form action={authenticate} className="form-stack">
        <input type="hidden" name="mode" value={mode} />
        {mode !== 'update' && <label>Email<input type="email" name="email" autoComplete="email" required /></label>}
        {mode !== 'recover' && <label>Password<input type="password" name="password" minLength={8} maxLength={128} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>}
        <button className="button" type="submit">{buttons[mode]}</button>
      </form>
      <nav className="form-links" aria-label="Account options">
        {mode !== 'login' && <Link href="/login">Sign in</Link>}
        {mode === 'login' && <><Link href="/signup">Create an account</Link><Link href="/reset-password">Forgot password?</Link></>}
      </nav>
    </section>
  );
}
