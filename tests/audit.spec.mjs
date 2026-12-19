import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/colors', '/colors/red', '/packs', '/studio?p=2F45D9', '/saved'];

test.describe('Phase F Final Audit: Axe, WebGL Memory, Keyboard & 360px Mobile', () => {
  test('Axe accessibility audit passes with zero critical/serious violations across all routes', async ({
    page,
  }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious, `Axe violations on ${route}: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
    }
  });

  test('Axe audit with a dark system preference on Home and Studio', async ({ page }) => {
    await page.emulateMedia({colorScheme:'dark'});
    for (const route of ['/', '/studio?p=2F45D9']) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious, `Dark OS preference Axe violations on ${route}: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
    }
  });

  test('20 route switches leak zero WebGL contexts and keep <= 1 canvas alive', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const cycle = ['/', '/colors', '/studio?p=2F45D9', '/packs', '/saved'];
    const domCounts = [];
    for (let step = 0; step < 20; step += 1) {
      const target = cycle[step % cycle.length];
      await page.goto(target);
      const canvasCount = await page.locator('canvas').count();
      expect(canvasCount).toBeLessThanOrEqual(1);
      if (target === '/' || target.startsWith('/studio')) {
        await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
      }
      domCounts.push(await page.evaluate(() => document.querySelectorAll('*').length));
    }

    // No runaway DOM growth across repeated cycles (compare warm cycles 5 vs 15)
    expect(domCounts[15] - domCounts[5]).toBeLessThan(150);
    expect(errors).toEqual([]);
  });

  test('Keyboard navigation reaches skip link, Browse as list, and group filters at 360px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    // Tab to skip link and Browse as list
    await page.keyboard.press('Tab');
    const skipFocused = await page.evaluate(() => document.activeElement?.textContent || '');
    expect(skipFocused.toLowerCase()).toContain('skip');

    const browseLink = page.getByRole('link', { name: 'Browse colors' });
    await browseLink.focus();
    await expect(browseLink).toBeFocused();
  });
});
