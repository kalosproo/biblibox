'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Check, ChevronLeft, ChevronRight, Clock3, MonitorSmartphone, PenLine } from 'lucide-react';
import { readEntries, prefix, categories, type RecordEntry, type Category } from '@/lib/guest-records';

const pageSize = 6;

export function GuestJournal({ query = '' }: { query?: string }) {
  const [entries, setEntries] = useState<RecordEntry[]>([]);
  const dateInput = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState('All');
  const [historyQuery, setHistoryQuery] = useState(query);
  const [page, setPage] = useState(0);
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
      const updated = readEntries();
      setEntries(updated);
      const index = updated.findIndex(entry => entry.category === category && entry.name === name);
      setPage(Math.max(0, Math.floor(index / pageSize)));
      setHistoryQuery('');
      setFilter('All');
      setNotice(name + ' saved as completed.');
      form.reset();
    } catch { setNotice('Could not save this entry in your browser.'); }
  }
  const needle = historyQuery.trim().toLowerCase();
  const visible = entries.filter(entry => (filter === 'All' || entry.category === filter) && entry.name.toLowerCase().includes(needle));
  const last = Math.max(0, Math.ceil(visible.length / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const rows = visible.slice(start, start + pageSize);
  return <section className="journal-pane guest-log" aria-label="Personal watch history">
    <header><h2 id="log-title"><PenLine aria-hidden size={20} />Log a finished title</h2>
      <span><MonitorSmartphone size={16} aria-hidden />Saved in this browser only</span>
    </header>
    <form className="journal-form" onSubmit={save}>
      <label>Title<input name="name" required maxLength={180} placeholder="What did you finish?" /></label>
      <label>Category<select name="category">{categories.map(category => <option key={category}>{category}</option>)}</select></label>
      <label>Finished on<input name="finished" type="date" required ref={dateInput} /></label>
      <button className="button"><Check size={17} aria-hidden />Save as completed</button>
    </form>
    <p role="status">{notice}</p>
    <div className="history-heading" id="history"><h2><Clock3 size={18} aria-hidden />Watch history</h2>
    <div className="journal-tabs">{entries.length > 0 && ['All', ...categories].map(category => <button key={category} aria-pressed={filter === category} onClick={() => { setFilter(category); setPage(0); }}>{category}</button>)}</div>
    </div>
    {entries.length > 0 && (entries.length > pageSize || historyQuery) && <div className="history-tools">
      <input type="search" aria-label="Search watch history" placeholder="Search watch history" value={historyQuery}
        onChange={event => { setHistoryQuery(event.target.value); setPage(0); }} />
      <span aria-live="polite">{visible.length ? start + 1 + '–' + (start + rows.length) + ' of ' + visible.length : '0 titles'}</span>
      {last > 0 && <div className="ticket-controls">
        <button type="button" aria-label="Previous history page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button>
        <button type="button" aria-label="Next history page" disabled={current === last} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button>
      </div>}
    </div>}
    {rows.length ? <ul className="journal-records">{rows.map(entry => <li key={entry.category + entry.name}><strong>{entry.name}</strong><span>{entry.category}</span><span>Completed</span><time dateTime={entry.finished}>{entry.finished}</time></li>)}</ul> : <p>{entries.length ? 'No entries match this view.' : 'Save your first title above to start your history.'}</p>}
  </section>;
}

