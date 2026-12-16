export const categories = ['Movies', 'Anime', 'Web series'] as const;
export type Category = typeof categories[number];
export type RecordEntry = { name: string; category: Category; finished: string };
export const prefix = 'biblibox:journal:v1:';

export function readEntries(): RecordEntry[] {
  const records: RecordEntry[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    if (value && typeof value.name === 'string' && categories.includes(value.category) && typeof value.finished === 'string') records.push(value);
  }
  return records.sort((a, b) => b.finished.localeCompare(a.finished) || a.name.localeCompare(b.name));
}

