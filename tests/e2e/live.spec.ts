import { expect, test } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
const username = process.env.E2E_USERNAME;

test('live collection smoke with a disposable public account', async ({ page, browser }) => {
  test.skip(!email || !password || !username, 'Set E2E_EMAIL, E2E_PASSWORD and E2E_USERNAME for a disposable Supabase account.');
  test.setTimeout(120000);
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email!);
  await page.getByLabel('Password', { exact: true }).fill(password!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/\/(?:onboarding|home)$/);
  if (page.url().endsWith('/onboarding')) {
    await page.getByLabel('Username').fill(username!);
    await page.getByLabel('Display name').fill('Collection test');
    await page.getByRole('button', { name: 'Create your profile' }).click();
  }
  await expect(page).toHaveURL(/\/home$/);

  for (const path of ['/title/movie/157336', '/title/tv/1399', '/title/movie/129']) {
    await page.goto(path);
    const add = page.getByRole('button', { name: 'Add to collection', exact: true });
    if (await add.isVisible()) await add.click();
    await expect(page.getByRole('heading', { name: 'Your collection' })).toBeVisible();
  }

  await page.goto('/title/tv/1399');
  await page.getByRole('button', { name: '+1 episode', exact: true }).click();
  await expect(page.getByText('Collection updated.')).toBeVisible();
  const shelf = `smoke-${Date.now()}`;
  await page.goto('/lists');
  await page.getByText('Create a shelf', { exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Smoke test shelf');
  await page.getByLabel('Shelf address').fill(shelf);
  await page.getByRole('button', { name: 'Create shelf', exact: true }).click();
  await expect(page).toHaveURL(/\/lists\/[a-f0-9-]+$/);
  await page.getByRole('button', { name: 'Add to shelf', exact: true }).click();
  await expect(page.getByText('Shelf updated.')).toBeVisible();

  const guest = await browser.newContext();
  try {
    const publicPage = await guest.newPage();
    await publicPage.goto(new URL(`/u/${username}/lists/${shelf}`, page.url()).href);
    await expect(publicPage.getByRole('heading', { name: 'Smoke test shelf' })).toBeVisible();
    const card = await guest.request.get(new URL(`/api/og/profile/${username}`, page.url()).href);
    expect(card.status()).toBe(200);
    expect(card.headers()['content-type']).toContain('image/png');
  } finally {
    await guest.close();
  }
  await page.getByRole('button', { name: 'Organize shelf' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete shelf' }).click();
  await expect(page).toHaveURL(/\/lists$/);
});
