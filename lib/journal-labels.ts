const languages = new Intl.DisplayNames(['en'], { type: 'language' });
export function languageName(code: string) {
  try { return languages.of(code) ?? code; }
  catch { return code; }
}

export const statusLabel: Record<string, string> = {
  planned: 'Plan to watch', watching: 'Watching', completed: 'Completed', paused: 'On hold', dropped: 'Dropped',
};
export const typeLabel: Record<string, string> = { movie: 'Movies', series: 'Web series', anime: 'Anime' };
