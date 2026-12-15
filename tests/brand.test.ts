import { expect, test } from 'vitest';
import { brand } from '../lib/brand';

test('uses the specified product name', () => {
  expect(brand).toBe('Biblibox');
});
