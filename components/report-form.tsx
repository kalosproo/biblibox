'use client';

import { useActionState } from 'react';
import { reportProfile } from '@/app/report-action';

export function ReportForm({ username }: { username: string }) {
  const [result, action, pending] = useActionState(reportProfile, null);
  return <details><summary>Report this profile</summary><form className="form-stack" action={action}>
    <input type="hidden" name="username" value={username} />
    <label>Reason<textarea name="reason" minLength={3} maxLength={500} required /></label>
    <button className="button secondary" disabled={pending}>Submit report</button>
    {result && <p role="status">{result.message}</p>}
  </form></details>;
}
