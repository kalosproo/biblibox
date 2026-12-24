'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function PasswordField({ creating }: { creating: boolean }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return <div className="password-field">
    <label htmlFor="account-password">Password</label>
    <div>
      <input id="account-password" type={visible ? 'text' : 'password'} name="password"
        minLength={8} maxLength={128} autoComplete={creating ? 'new-password' : 'current-password'}
        aria-describedby={creating ? 'password-length' : undefined} required />
      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
        onClick={() => setVisible(!visible)}><Icon size={18} aria-hidden /></button>
    </div>
    {creating && <small id="password-length">Use at least 8 characters.</small>}
  </div>;
}
