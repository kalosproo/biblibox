'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Poster } from './poster';
import { AddEntry } from './entry-forms';
import type { TitleSummary } from '@/lib/providers/types';

export function TitleSearch() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [result, setResult] = useState<{ key: string; titles: TitleSummary[]; error?: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const statusId = useId();
  const term = query.trim();
  const key = `${type}:${term}`;

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ q: term, type });
      try {
        const response = await fetch(`/api/search?${params}`, { signal: controller.signal });
        const data = await response.json();
        if (!controller.signal.aborted) setResult({ key, titles: data.results ?? [], error: data.error });
      } catch {
        if (!controller.signal.aborted) setResult({ key, titles: [], error: 'Search is temporarily unavailable.' });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [term, type, key]);

  const current = result?.key === key ? result : null;
  const status = term.length < 2 ? 'Enter at least two characters.' : current?.error ??
    (current ? (current.titles.length ? `${current.titles.length} results` : 'No matching titles.') : 'Searching…');
  return (
    <>
      <div className="search-controls form-stack">
        <label>Title<input ref={input} type="search" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} aria-describedby={statusId} /></label>
        <label>Media type<select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">All titles</option><option value="movie">Movies</option><option value="series">Series</option><option value="anime">Anime</option>
        </select></label>
      </div>
      <p id={statusId} role="status">{status}</p>
      <div className="poster-grid">{current?.titles.map((title) => <article className="entry-editor" key={`${title.source_kind}:${title.external_id}`}><Poster title={title} /><AddEntry title={title} /></article>)}</div>
    </>
  );
}
