import { expect, test } from 'vitest';
import { normalizeImport } from '../lib/validation/import';

test('maps CSV values without treating the string false as true', () => {
  expect(normalizeImport({ status: 'watching', is_private: 'false', has_spoilers: 'true', rating: '8.5', episodes_watched: '4' }))
    .toMatchObject({ status: 'watching', is_private: false, has_spoilers: true, rating: 8.5, episodes_watched: 4 });
});
