import { expect, test } from 'vitest';
import { redirectPath, username } from '../lib/validation/profile';

test('normalizes usernames, rejects reserved names and checks length', () => {
  expect(username.parse(' Film_Fan ')).toBe('film_fan');
  for (const value of ['ADMIN', 'no', 'film-fan', 'a'.repeat(21)]) {
    expect(username.safeParse(value).success).toBe(false);
  }
});

test('limits account redirects to explicitly allowed destinations', () => {
  expect(redirectPath('/reset-password?mode=update')).toBe('/reset-password?mode=update');
  for (const value of ['//example.com', 'https://example.com', '/\\example.com', '/settings']) {
    expect(redirectPath(value)).toBe('/home');
  }
});
