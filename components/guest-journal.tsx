'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

const categories = ['Movies', 'Anime', 'Web series'] as const;
type Category = typeof categories[number];
type RecordEntry = { name: string; category: Category; finished: string };
const prefix = 'biblibox:journal:v1:';

function readEntries(): RecordEntry[] {
  const records: RecordEntry[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    if (value && typeof value.name === 'string' && categories.includes(value.category) && typeof value.finished === 'string') records.push(value);
  }
  return records.sort((a, b) => b.finished.localeCompare(a.finished) || a.name.localeCompare(b.name));
}

export function GuestJournal({ query = '' }: { query?: string }) {
  const [entries, setEntries] = useState<RecordEntry[]>([]);
  const dateInput = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState('All');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (dateInput.current) dateInput.current.defaultValue = new Date().toLocaleDateString('sv-SE');
    function refresh() {
      try { setEntries(readEntries()); }
      catch { setNotice('Browser storage is unavailable. Check your browser settings to save entries.'); }
    }
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get('name')).trim();
    const category = fields.get('category') as Category;
    const finished = String(fields.get('finished'));
    if (!name) { setNotice('Enter a title to save.'); return; }
    try {
      localStorage.setItem(prefix + category + ':' + name.toLowerCase(), JSON.stringify({ name, category, finished }));
      setEntries(readEntries());
      setFilter('All');
      setNotice(name + ' saved as completed.');
      form.reset();
    } catch { setNotice('Could not save this entry in your browser.'); }
  }
  const visible = entries.filter(entry => (filter === 'All' || entry.category === filter) && entry.name.toLowerCase().includes(query.toLowerCase()));
  return <section className="journal-pane" aria-label="Personal watch history">
    <h2 id="log-title">Log a finished title</h2>
    <p>Guest journal · Saved in this browser</p>
    <form className="journal-form" onSubmit={save}>
      <label>Title<input name="name" required maxLength={180} placeholder="What did you finish?" /></label>
      <label>Category<select name="category">{categories.map(category => <option key={category}>{category}</option>)}</select></label>
      <label>Finished on<input name="finished" type="date" required ref={dateInput} /></label>
      <button className="button">Save as completed</button>
    </form>
    <p role="status">{notice}</p>
    <h2>Watch history</h2>
    <div className="journal-tabs">{['All', ...categories].map(category => <button key={category} aria-pressed={filter === category} onClick={() => setFilter(category)}>{category}</button>)}</div>
    {visible.length ? <ul className="journal-records">{visible.map(entry => <li key={entry.category + entry.name}><strong>{entry.name}</strong><span>{entry.category}</span><span>Completed</span><time dateTime={entry.finished}>{entry.finished}</time></li>)}</ul> : <p>{entries.length ? 'No entries match this view.' : 'Your first completed title will appear here.'}</p>}
  </section>;
}

