import Link from 'next/link';
import { confirmEmail } from '@/app/(auth)/actions';
import { emailConfirmation } from '@/lib/validation/auth';

export const metadata = { title: 'Confirm your email' };

export default async function ConfirmEmailPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const confirmation = emailConfirmation.safeParse(params);
  return <section className="form-page">
    <h1>Confirm your email</h1>
    {confirmation.success ? <form action={confirmEmail} className="form-stack">
      <p>Continue to finish the request from your email.</p>
      <input type="hidden" name="token_hash" value={confirmation.data.token_hash} />
      <input type="hidden" name="type" value={confirmation.data.type} />
      <button className="button" type="submit">Confirm and continue</button>
    </form> : <>
      <p>This link is incomplete. Open the latest link from your email or request another one.</p>
      <Link className="button" href="/login">Back to sign in</Link>
    </>}
  </section>;
}
