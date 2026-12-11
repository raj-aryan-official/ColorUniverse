import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/colors', '/packs', '/studio?p=2F45D9', '/saved'];

test.describe('Part 4 Light & Dark Mode Design Audit', () => {
  test('applies exact Light & Dark CSS tokens, theme-color meta, and favicon variant', async ({
    page,
  }) => {
    await page.goto('/');
    const lightTokens = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        bg: cs.getPropertyValue('--bg').trim().toUpperCase(),
        surface1: cs.getPropertyValue('--surface-1').trim().toUpperCase(),
        ink: cs.getPropertyValue('--ink').trim().toUpperCase(),
        accent: cs.getPropertyValue('--accent').trim().toUpperCase(),
        meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content')?.toUpperCase(),
        icon: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
      };
    });
    expect(lightTokens).toEqual({
      bg: '#F7F5EF',
      surface1: '#FFFFFF',
      ink: '#16140F',
      accent: '#2F45D9',
      meta: '#F7F5EF',
      icon: '/favicon.svg',
    });

    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const darkTokens = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        theme: document.documentElement.dataset.theme,
        bg: cs.getPropertyValue('--bg').trim().toUpperCase(),
        surface1: cs.getPropertyValue('--surface-1').trim().toUpperCase(),
        ink: cs.getPropertyValue('--ink').trim().toUpperCase(),
        accent: cs.getPropertyValue('--accent').trim().toUpperCase(),
        meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content')?.toUpperCase(),
        icon: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
      };
    });
    expect(darkTokens).toEqual({
      theme: 'dark',
      bg: '#0C0C10',
      surface1: '#15151B',
      ink: '#EEEBE3',
      accent: '#93A2FF',
      meta: '#0C0C10',
      icon: '/favicon.svg',
    });
  });

  test('passes color-contrast in Light and Dark mode at 390px and 1440px', async ({ page }) => {
    test.setTimeout(90000);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const dark of [false, true]) {
        await page.goto('/');
        if (dark) {
          const sw = page.getByRole('switch', { name: 'Dark mode' });
          if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
        }
        for (const route of ROUTES) {
          await page.goto(route);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await page.waitForTimeout(120);
          const res = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
          expect(
            res.violations,
            `Contrast violation on ${route} (${width}px, dark=${dark}): ${JSON.stringify(res.violations)}`,
          ).toEqual([]);
        }
      }
    }
  });
});
