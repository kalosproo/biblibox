import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT || 3100);
const origin = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  use: { baseURL: origin, browserName: 'chromium' },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port ' + port,
    url: origin,
    env: { NEXT_PUBLIC_SITE_URL: origin },
    timeout: 90000,
  },
});
