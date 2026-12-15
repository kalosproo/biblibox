import { expect, test } from '@playwright/test';

for (const width of [360, 1440]) {
  test(`public pages fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, heading] of [
      ['/', 'Biblibox'], ['/login', 'Welcome back'], ['/signup', 'Start your collection'],
      ['/reset-password', 'Reset your password'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms'],
    ]) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test('the backdrop controls work under production CSP', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Dune: Part Two', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Next backdrop' }).click();
  await expect(page.locator('.theatre-controls').getByText('Interstellar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Start your collection' }).click();
  await expect(page).toHaveURL(/\/signup$/);
});

test('guest requests cannot reach account pages or private profile endpoints', async ({ request }) => {
  for (const path of ['/home', '/library', '/lists', '/settings', '/stats', '/search', '/api/export?format=json']) {
    const response = await request.get(path, { maxRedirects: 0 });
    if (response.status() === 200) {
      // Next.js can stream a redirect inside a successful document response.
      expect(await response.text()).toContain('NEXT_REDIRECT');
    } else {
      expect(response.status()).toBe(307);
      expect(response.headers().location).toContain('/login');
    }
  }
  for (const path of ['/u/absent_profile', '/u/absent_profile/stats', '/api/og/profile/absent_profile', '/api/qr?path=%2Fu%2Fabsent_profile']) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
  }
});

test('HTTP headers, invalid inputs and a public title QR', async ({ request }) => {
  const first = await request.get('/');
  const second = await request.get('/');
  const csp = first.headers()['content-security-policy'];
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toMatch(/'nonce-[a-zA-Z0-9+/]+=*'/);
  expect(csp).not.toBe(second.headers()['content-security-policy']);
  expect(first.headers()['x-content-type-options']).toBe('nosniff');
  expect((await request.get('/api/search?q=a')).status()).toBe(400);
  expect((await request.get('/api/cron/refresh-titles')).status()).toBe(401);
  expect((await request.get('/api/qr?path=%2F%2Fexample.com')).status()).toBe(400);

  const qr = await request.get('/api/qr?path=%2Ftitle%2Fmovie%2F129');
  expect(qr.status()).toBe(200);
  expect(qr.headers()['content-type']).toContain('image/svg+xml');
  expect(await qr.text()).toContain('<svg');
});

test('the production service worker serves its fallback when offline', async ({ page, context, request }) => {
  const manifest = await request.get('/manifest.webmanifest');
  expect(await manifest.json()).toMatchObject({ name: 'Biblibox', display: 'standalone' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto('/offline-probe', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'You’re offline.' })).toBeVisible();
});
