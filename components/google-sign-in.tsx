'use client';

import { getApps, initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver, getAuth, GoogleAuthProvider,
  initializeAuth, inMemoryPersistence, signInWithPopup, signOut,
} from 'firebase/auth';
import { useState } from 'react';
import { startGoogleEmailSignIn } from '@/app/(auth)/actions';
import { firebaseConfig } from '@/lib/firebase/public-config';

export function GoogleSignIn() {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function signIn() {
    if (pending) return;
    if (!firebaseConfig.apiKey) {
      setMessage('Google sign-in is awaiting configuration.');
      return;
    }
    setPending(true);
    setMessage('');
    try {
      const existing = getApps().find(({ name }) => name === 'biblibox-auth');
      const auth = existing ? getAuth(existing) : initializeAuth(initializeApp(firebaseConfig, 'biblibox-auth'), {
        persistence: inMemoryPersistence,
        popupRedirectResolver: browserPopupRedirectResolver,
      });
      const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
      try {
        const state = await startGoogleEmailSignIn(await user.getIdToken());
        setMessage({
          sent: 'Check your email for the link to finish signing in.',
          limited: 'Too many attempts. Try again in 15 minutes.',
          configuration: 'Google sign-in is awaiting configuration.',
          failed: 'Could not send the sign-in link. Try again.',
        }[state]);
      } finally {
        await signOut(auth);
      }
    } catch {
      setMessage('Google sign-in did not finish. Allow the popup and try again.');
    } finally {
      setPending(false);
    }
  }

  return <div className="form-stack">
    <button className="button secondary" type="button" onClick={signIn} disabled={pending} aria-busy={pending}>{pending ? "Connecting to Google…" : "Continue with Google"}</button>
    {message && <p role="status">{message}</p>}
  </div>;
}
