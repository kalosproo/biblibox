import type { Json } from './supabase/database.types';

export function ambientTone(value: Json) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '#252127';
  return typeof value.dark === 'string' && /^#[0-9a-f]{6}$/i.test(value.dark) ? value.dark : '#252127';
}
