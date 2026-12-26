import { expect, test } from '@playwright/test';

for (const width of [320, 360, 375, 390, 430, 768, 1024, 1440, 1680]) {
  test(`public pages fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, heading] of [
      ['/', 'Your watch journal'], ['/library', 'Your watch journal'], ['/login', 'Welcome back'], ['/signup', 'Start your collection'],
      ['/reset-password', 'Reset your password'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms'],
    ]) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test('the sample catalogue and favicon appear under production CSP', async ({ page, request }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const shelf = page.getByRole('region', { name: 'Sample shelf' });
  await expect(shelf.getByRole('link', { name: /Interstellar/ })).toHaveAttribute('href', '/title/movie/157336');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true }).first()).toHaveAttribute('href', '/login');
  await page.getByRole('button', { name: 'Compact list' }).click();
  await expect(page.getByRole('button', { name: 'Compact list' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.locator('link[rel="icon"][href^="/favicon.ico"]')).toHaveCount(1);
  const favicon = await request.get('/favicon.ico');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('icon');
  await page.getByRole('searchbox').fill('Interstellar');
  await page.getByRole('dialog', {name:'Search catalogue'}).getByRole('button', { name: 'Search', exact: true }).click();
  await expect(shelf.getByRole('link')).toHaveCount(1);
  await shelf.getByRole('link', { name: /Interstellar/ }).click();
  await expect(page.getByRole('heading', { name: 'Interstellar' })).toBeVisible();
  await page.getByRole('link', { name: 'Sign in to add this title' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('guest requests cannot reach account pages or private profile endpoints', async ({ request }) => {
  expect((await request.get('/library')).status()).toBe(200);
  for (const path of ['/home', '/lists', '/settings', '/stats', '/search', '/api/export?format=json']) {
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

test('email links show an explicit confirmation step without consuming the token on GET', async ({ page }) => {
  const response = await page.goto('/auth/confirm?token_hash=example_confirmation_token_1234&type=email');
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm and continue' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(/\/login\?notice=configuration$/);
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


test('guest records a completion date and finds it again by category after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Title', { exact: true }).fill('Frieren');
  await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('Anime');
  await page.getByLabel('Finished on').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save as completed' }).click();
  await expect(page.getByRole('status')).toContainText('Frieren saved');
  await page.reload();
  const journal = page.getByRole('region', { name: 'Personal watch history' });
  await journal.getByRole('button', { name: 'Movies' }).click();
  await expect(journal.getByText('Frieren', { exact: true })).toHaveCount(0);
  await journal.getByRole('button', { name: 'Anime' }).click();
  await expect(journal.getByRole('listitem')).toContainText('FrierenAnimeCompleted2026-12-01');
});

test('guest history keeps 1,200 local entries searchable with only six rendered', async ({ page }) => {
  await page.setViewportSize({width:320,height:740});
  await page.addInitScript(() => {
    for (let i = 0; i < 1200; i++) {
      const category = i % 2 ? 'Movies' : 'Anime';
      const name = 'Journal entry ' + String(i).padStart(4,'0');
      localStorage.setItem('biblibox:journal:v1:' + category + ':' + name.toLowerCase(),
        JSON.stringify({name,category,finished:'2025-04-12'}));
    }
  });
  await page.goto('/');
  const history = page.getByRole('region', { name: 'Personal watch history' });
  await expect(history.getByRole('listitem')).toHaveCount(6);
  await expect(history).toContainText('1–6 of 1200');
  await history.getByRole('button', {name:'Next history page'}).click();
  await expect(history).toContainText('7–12 of 1200');
  await history.getByRole('button', {name:'Movies'}).click();
  await expect(history).toContainText('1–6 of 600');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await history.getByRole('searchbox').fill('1199');
  await expect(history.getByRole('listitem')).toHaveCount(1);
  await expect(history).toContainText('Journal entry 1199');
});

test('a phone guest can read the guide, dismiss it and search the sample shelf', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const guide = page.getByRole('button', { name: 'How it works' });
  await guide.click();
  const help = page.getByRole('dialog', { name: 'Your first entry' });
  await expect(help).toContainText('Guest entries stay in this browser');
  expect(await help.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const field = page.getByRole('dialog', { name: 'Search catalogue' }).getByRole('searchbox');
  await expect(field).toBeFocused();
  await field.fill('Eega');
  await field.press('Enter');
  await expect(page).toHaveURL(/q=Eega#archive$/);
  await expect(page.getByRole('region', {name: 'Sample shelf'}).getByRole('link')).toHaveCount(1);
});

test('the journal has a still when motion is disabled, including after a live preference change', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?q=Eega');
  const canvas = page.locator('.projector canvas');
  if (await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))) {
    await expect(canvas).toHaveAttribute('data-rendered', 'true', {timeout: 12000});
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(canvas).not.toHaveAttribute('data-rendered', 'true');
  await expect(canvas).toHaveCSS('opacity', '0');
  await expect(page.locator('.projector').evaluate(el => getComputedStyle(el, '::before').backgroundImage)).resolves.toContain('reel.webp');
  expect((await request.get('/reel.webp')).ok()).toBe(true);
});

test('a guest can find Eega by name with trailing whitespace', async ({ page }) => {
  await page.goto('/?q=eega%20');
  await expect(page.getByRole('region', {name: 'Sample shelf'}).getByRole('link', {name: /Eega/i})).toHaveAttribute('href', '/title/movie/148265');
});

test('dark archive ignores system light mode and legacy preferences', async ({page})=>{
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.context().addCookies([{ name: 'biblibox_theme', value: 'light', url: page.url() }]);
  await page.reload();
  await expect(page.getByRole('button', { name: /switch light or dark theme/i })).toHaveCount(0);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.goto('/signup');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});

test('mobile navigation opens, closes with Escape and preserves keyboard focus',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto('/');
  const more=page.getByRole('button',{name:'More',exact:true});
  await more.click();
  await expect(page.getByRole('dialog',{name:'More destinations'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
});

test('browse featured titles and narrow the poster grid by genre', async ({ page }) => {
  await page.goto('/');
  const featured = page.locator('.journal-spotlight');
  await expect(featured.getByRole('heading', { name: 'Dune: Part Two' })).toBeVisible();
  await featured.getByRole('button', { name: 'Next featured title' }).click();
  await expect(featured.getByRole('link', { name: 'View title' })).toHaveAttribute('href', '/title/movie/157336');
  await featured.getByRole('button', { name: 'Previous featured title' }).click();
  await expect(featured.getByRole('heading', { name: 'Dune: Part Two' })).toBeVisible();
  const shelf = page.getByRole('region', { name: 'Sample shelf' });
  await shelf.getByLabel('Filter by genre').selectOption('Crime');
  await expect(shelf.getByRole('link')).toHaveCount(2);
  await shelf.getByLabel('Filter by genre').selectOption('');
  await expect(shelf.getByRole('link', { name: /Interstellar/ })).toBeVisible();
});

test('narrow guest controls and dialog stay readable with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const date = page.getByLabel('Finished on');
  await expect(date).toBeVisible();
  await expect.poll(() => date.evaluate(el => el.clientWidth)).toBeGreaterThan(180);
  await expect(page.getByRole('button', { name: 'Search', exact: true }).locator('svg')).toBeVisible();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'More destinations' });
  await expect(menu).toHaveCSS('background-color', 'rgb(28, 28, 30)');
  await expect(menu).toHaveCSS('animation-name', 'none');
  await menu.getByRole('button', { name: 'Close' }).click();
  await expect(menu).toBeHidden();
});

test('journal artwork yields to compact navigation without hiding actions', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.journal-spotlight');
  for (const width of [320, 390, 560, 561, 650, 651, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(hero.getByRole('link', { name: 'Log a title' })).toBeVisible();
    await expect(hero.getByRole('button', { name: 'Next featured title' })).toBeVisible();
    const nav = page.getByRole('navigation', { name: width <= 650 ? 'Primary navigation' : 'Watch archive' });
    await expect(nav.getByRole('link', { name: 'Library', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
    expect(await hero.evaluate(el => el.scrollWidth - el.clientWidth), String(width)).toBeLessThanOrEqual(1);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hero.getByRole('button', { name: 'Next featured title' }).click();
  await expect(hero.getByRole('heading', { name: 'Interstellar' })).toBeVisible();
  await expect(hero.locator('.feature-caption')).toHaveCSS('animation-name', 'none');
  await page.goto('/login');
  await expect(page.locator('.auth-glass')).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.getByRole('link',{name:'Register'})).toBeVisible();
  const password = page.getByLabel('Password', { exact: true });
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(password).toHaveAttribute('type', 'password');
});

test('capture public journal layouts for visual review', async ({ page }, info) => {
  test.skip(!process.env.JOURNAL_SNAPSHOTS, 'Optional local design review');
  test.setTimeout(90000);
  for (const [route, label] of [['/', 'journal'], ['/login', 'login']]) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [390, 1024, 1440]) {
      await page.setViewportSize({width, height: 820});
      await page.screenshot({ path: info.outputPath(label + '-' + width + '.png'), animations: 'disabled' });
    }
  }
});

test('phone filter disclosure preserves genre and keeps the layout switch reachable', async ({page}) => {
  await page.setViewportSize({width:390, height:820});
  await page.goto('/#archive');
  const shelf = page.getByRole('region', {name: 'Sample shelf'});
  const toggle = shelf.getByRole('button', {name:/Filter & sort/});
  const genre = shelf.getByLabel('Filter by genre');
  await expect(genre).toBeHidden();
  await toggle.click();
  await genre.selectOption('Crime');
  await toggle.click();
  await expect(toggle).toHaveText('Filter & sort (1)');
  await expect(genre).toBeHidden();
  await expect(shelf.getByRole('link')).toHaveCount(2);
  await shelf.getByRole('button', {name:'Compact list'}).click();
  await page.setViewportSize({width:1440, height:900});
  await expect(toggle).toBeHidden();
  await expect(genre).toHaveValue('Crime');
});

test('discovery below the journal opens title details and keeps journal access', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('.studio-bar .studio-brand')).toHaveText('Biblibox');
  const board = page.locator('.movie-board');
  await expect(board.getByRole('heading')).toHaveCount(3);
  await board.locator('.browse-art').first().scrollIntoViewIfNeeded();
  await expect(board.locator('.browse-art').first()).toBeInViewport();
  await expect(page.getByRole('link',{name:'Built by Kalospro'})).toHaveAttribute('href','https://muttukururahul.vercel.app/');
  await expect(board.getByRole('link',{name:/My journal/})).toHaveAttribute('href','#journal');
  const card = board.locator('.browse-tile').first();
  await expect(card).toContainText(/\d{4}(Movie|Show)/);
  const href = await card.getAttribute('href');
  expect(href).toMatch(/^\/title\/(movie|tv)\/\d+$/);
  await card.click();
  await expect(page).toHaveURL(href!);
});

test('title and information pages retain full navigation and mobile dock', async ({page}) => {
  for(const route of ['/title/movie/157336','/about','/privacy','/terms']) {
    await page.goto(route);
    for(const width of [1103,390,320]) {
      await page.setViewportSize({width,height:820});
      const nav = page.getByRole('navigation',{name:width>650?'Watch archive':'Primary navigation'});
      for(const name of ['Home','Library','Log a title','Insights']) {
        await expect(nav.getByRole('link',{name,exact:true})).toBeVisible();
      }
      await expect(nav.getByRole('button',{name:'More'})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});
