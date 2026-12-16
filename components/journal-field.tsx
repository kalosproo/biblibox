'use client';
import { useActionState } from 'react';
import { saveJournalField } from '@/app/journal-actions';
export function JournalField({entry,body,target}:{entry?:string;body?:string;target?:number}) {
  const [message,action,pending]=useActionState(saveJournalField,'');
  return <form action={action} className="form-stack">
    {entry ? <><input type="hidden" name="entry" value={entry}/><label>Private notes<textarea name="body" maxLength={4000} defaultValue={body} /></label></> :
    <><input type="hidden" name="field" value="goal"/><label>Monthly title goal<input name="target" type="number" min="1" max="999" required defaultValue={target}/></label></>}
    <button className="button secondary" disabled={pending}>{entry?'Save private note':'Save monthly goal'}</button>{message && <p role="status">{message}</p>}
  </form>;
}
