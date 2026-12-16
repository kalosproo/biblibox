import type { FullEntry } from '../entries';

function ordered(items: Record<string, number>, byCount = false) {
  return Object.entries(items).sort(([a, countA], [b, countB]) => byCount ? countB - countA || a.localeCompare(b) : a.localeCompare(b));
}

export function collectionStats(entries: FullEntry[]) {
  let minutes = 0;
  const types: Record<string, number> = {};
  const statuses: Record<string, number> = {};
  const languages: Record<string,number> = {};
  const watchedTypes: Record<string,number> = {};
  const years: Record<string,number> = {};
  const genres: Record<string, number> = {};
  const ratings: Record<string, number> = {};
  const decades: Record<string, number> = {};
  const months: Record<string, number> = {};
  for (const entry of entries) {
    const { title } = entry;
    const type = entry.type_override ?? title.media_type;
    if (entry.status === 'completed') {
      watchedTypes[type] = (watchedTypes[type] ?? 0) + 1;
      if (title.original_language) languages[title.original_language] = (languages[title.original_language] ?? 0) + 1;
      if (entry.finished_on) { const year=entry.finished_on.slice(0,4); years[year]=(years[year] ?? 0)+1; }
    }
    types[type] = (types[type] ?? 0) + 1;
    statuses[entry.status] = (statuses[entry.status] ?? 0) + 1;
    for (const genre of new Set(title.genres)) genres[genre] = (genres[genre] ?? 0) + 1;
    if (entry.rating !== null) {
      const rating = entry.rating.toFixed(1);
      ratings[rating] = (ratings[rating] ?? 0) + 1;
    }
    if (title.release_date) {
      const decade = `${title.release_date.slice(0, 3)}0s`;
      decades[decade] = (decades[decade] ?? 0) + 1;
    }
    if (entry.finished_on) {
      const month = entry.finished_on.slice(0, 7);
      months[month] = (months[month] ?? 0) + 1;
    }
    const completed = Number(entry.status === 'completed');
    if (title.source_kind === 'movie') {
      minutes += (completed + entry.rewatch_count) * (title.runtime_minutes ?? 0);
    } else {
      const total = title.episode_count ?? 0;
      const watched = Math.max(entry.episodes_watched, completed * total);
      minutes += (watched + entry.rewatch_count * total) * (title.runtime_minutes ?? 0);
    }
  }
  return {
    languages: ordered(languages,true), watchedTypes: ordered(watchedTypes), years:ordered(years),
    count: entries.length, hours: Math.round(minutes / 6) / 10,
    types: ordered(types), statuses: ordered(statuses), genres: ordered(genres, true).slice(0, 10),
    ratings: Object.entries(ratings).sort(([a], [b]) => Number(a) - Number(b)),
    decades: ordered(decades), months: ordered(months),
  };
}
