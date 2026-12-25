'use client';
import { Search } from 'lucide-react';
import { GlassSelect } from '@/components/glass-controls';


import { useEffect, useId, useState } from 'react';
import { Poster } from './poster';
import { AddEntry } from './entry-forms';
import type { TitleSummary } from '@/lib/providers/types';

export function TitleSearch({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [recent, setRecent] = useState<string[]>([]);
  const [type, setType] = useState('');
  const [result, setResult] = useState<{ key: string; titles: TitleSummary[]; error?: string } | null>(null);
  const [attempt,retry]=useState(0);
  const statusId = useId();
  const term = query.trim();
  const key = `${type}:${term}`;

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
  }, [term, type, key, attempt]);

  const current = result?.key === key ? result : null;
  const status = term.length < 2 ? 'Enter at least two characters.' : current?.error ??
    (current ? (current.titles.length ? `${current.titles.length} results` : 'No matching titles.') : 'Searching…');
  return (
    <>
      {term.length < 2 && recent.length > 0 && <nav className="journal-tabs" aria-label="Recent searches">{recent.map(value => <button type="button" key={value} onClick={() => setQuery(value)}>{value}</button>)}</nav>}
      <div className="search-controls form-stack glass-controls">
        <label className="saved-query">Title<span><Search size={17} aria-hidden /><input placeholder="Search movies, shows or anime" type="search" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} onFocus={() => { try { const saved = JSON.parse(localStorage.getItem("biblibox-searches") ?? "[]"); if (Array.isArray(saved)) setRecent(saved.filter((value: unknown) => typeof value === "string").slice(0,6)); } catch {} }} onBlur={() => { if (term.length >= 2) { const next = [term, ...recent.filter(value => value !== term)].slice(0, 6); setRecent(next); try { localStorage.setItem("biblibox-searches", JSON.stringify(next)); } catch {} } }} aria-describedby={statusId} /></span></label>
        <label>Media type<GlassSelect label="Media type" value={type} onValueChange={setType}>
          <option value="">All titles</option><option value="movie">Movies</option><option value="series">Series</option><option value="anime">Anime</option>
        </GlassSelect></label>
      </div>
      <p id={statusId} className={current?.error ? "feedback-panel" : undefined} role={current?.error ? "alert" : "status"}>{status}</p>
      {current?.error && <button type="button" className="button secondary" onClick={()=>{setResult(null);retry(n=>n+1);}}>Retry search</button>}
      <div className="poster-grid search-results" aria-busy={term.length>=2 && !current}>{(term.length>=2 ? (current ?? result)?.titles : [])?.map((title) => <article className="entry-editor" key={`${title.source_kind}:${title.external_id}`}><Poster title={title} /><AddEntry title={title} /></article>)}</div>
    </>
  );
}
