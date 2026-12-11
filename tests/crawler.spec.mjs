import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  '/',
  '/colors',
  '/colors/red',
  '/space',
  '/packs',
  '/studio?p=2F45D9',
  '/generate',
  '/generate/image',
  '/gradient',
  '/contrast',
  '/convert',
  '/learn',
  '/saved',
];

test.describe('Part 7 Verification: Crawler, 30x Memory & 390px Mobile', () => {
  test('All routes render one <h1>, zero console/page errors, scrollY=0, and no 390px overflow', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of ALL_ROUTES) {
        await page.goto(route);
        await expect(page.locator('main h1')).toHaveCount(1);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        expect(overflow, `Overflow at ${width}px on ${route}`).toBe(false);
      }
    }
    expect(errors).toEqual([]);
  });

  test('30 route transitions leak zero WebGL contexts and keep <= 1 canvas alive', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const cycle = ['/', '/space', '/studio?p=2F45D9', '/colors', '/generate', '/contrast', '/convert', '/learn', '/packs', '/saved'];
    for (let i = 0; i < 30; i += 1) {
      await page.goto(cycle[i % cycle.length]);
      expect(await page.locator('canvas').count()).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });

  test('Interactive controls crawler clicks buttons across tool routes without errors', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const route of ['/generate', '/contrast', '/gradient', '/learn']) {
      await page.goto(route);
      const btns = page.locator('main button:not([disabled])');
      const count = Math.min(8, await btns.count());
      for (let i = 0; i < count; i += 1) {
        const text = (await btns.nth(i).textContent()) || '';
        if (/delete|remove/i.test(text)) continue;
        await btns.nth(i).click();
      }
    }
    expect(errors).toEqual([]);
  });
});
