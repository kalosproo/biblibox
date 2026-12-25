import { test, expect } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// Exercise the actual editor markup without a database, login or a test-only app route.
async function editorMarkup() {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { '@': process.cwd() } },
    plugins: [{
      name: 'inert-entry-actions',
      load(id) {
        if (id.endsWith('/app/entry-actions.ts')) {
          return 'export function addEntry() {} export function editEntry() {}';
        }
      },
    }],
  });
  try {
    const { EditEntry } = await vite.ssrLoadModule('/components/entry-forms.tsx');
    return renderToStaticMarkup(createElement(EditEntry, {
      entry: { id: 'sample', status: 'completed', rewatch_count: 0, finished_on: '2026-12-17' },
      title: { source_kind: 'movie', media_type: 'movie' },
    }));
  } finally {
    await vite.close();
  }
}

test('collection editor keeps controls inset and groups dates, flags and actions', async ({ page }) => {
  const markup = await editorMarkup();
  // Use the real site stylesheet stack, typography and workspace margins.
  await page.goto('/about');
  await page.locator('.archive-workspace').evaluate((workspace, html) => {
    workspace.innerHTML = '<article class="title-details"><header class="title-hero"></header>' +
      '<div class="container-width page-stack">' + html + '</div></article>';
  }, markup);
  await page.evaluate(() => document.fonts.ready);
  const editor = page.locator('.entry-card');
  await expect(editor.getByRole('heading', { name: 'Your collection' })).toBeVisible();
  for (const width of [320, 390, 768, 1103, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const layout = await editor.evaluate(card => {
      const box = card.getBoundingClientRect();
      const rows = (selector: string) => Array.from(card.querySelectorAll(selector),
        el => Math.round(el.getBoundingClientRect().top));
      // Measure the visible checkbox rows, not Radix's invisible form proxies.
      const controls = card.querySelectorAll('h2, textarea, .entry-fields input:not([type=hidden]), .glass-select, .glass-check-row, .entry-actions button');
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        inset: Math.min(...Array.from(controls, el => {
          const rect = el.getBoundingClientRect();
          return Math.min(rect.left - box.left, box.right - rect.right);
        })),
        dates: rows('input[type=date]'),
        flags: rows('.glass-check-row'),
        actions: rows('.entry-actions button'),
      };
    });
    expect(layout.overflow, String(width)).toBeLessThanOrEqual(0);
    expect(layout.inset, String(width)).toBeGreaterThanOrEqual(12);
    if (width >= 768) {
      for (const group of [layout.dates, layout.flags, layout.actions]) {
        expect(group.length).toBeGreaterThanOrEqual(2);
        expect(Math.max(...group) - Math.min(...group), String(width)).toBeLessThanOrEqual(2);
      }
    }
  }
});
