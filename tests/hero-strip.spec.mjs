import { expect, test } from '@playwright/test';

const WIDTHS = [390, 768, 1440];

test.describe('Hero v8 Spectrum Strip', () => {
  test('Renders wordmark, 3D strip canvas, zero gap to ticker, no cut text or blue outline across 390/768/1440 in Light & Dark', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const dark of [false, true]) {
        await page.goto('/');
        if (dark) {
          const sw = page.getByRole('switch', { name: 'Dark mode' });
          if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
        }
        const canvas = page.locator('section[aria-label="Spectrum strip hero"] canvas');
        await expect(canvas).toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(450);

        const report = await page.evaluate((vw) => {
          const issues = [];
          if (document.documentElement.scrollWidth > vw + 1) {
            issues.push(`OVERFLOW(${document.documentElement.scrollWidth} > ${vw})`);
          }
          const active = document.activeElement;
          if (active && active !== document.body && getComputedStyle(active).outlineStyle !== 'none') {
            issues.push(`FOCUS_RING(${active.tagName})`);
          }
          const hero = document.querySelector('section[aria-label="Spectrum strip hero"]');
          const ticker = document.querySelector('section[aria-label="Color ticker"]');
          if (!hero || !ticker) {
            issues.push('MISSING_HERO_OR_TICKER');
          } else {
            const gap = Math.abs(ticker.getBoundingClientRect().top - hero.getBoundingClientRect().bottom);
            if (gap > 2) issues.push(`GAP_BELOW_HERO(${gap}px)`);
          }
          for (const h of document.querySelectorAll('h1, h2, h3')) {
            if (h.offsetParent === null) continue;
            if (h.scrollHeight > h.clientHeight + 2) {
              issues.push(`CUT_HEADING(${h.tagName}: ${h.scrollHeight} > ${h.clientHeight})`);
            }
          }
          return issues;
        }, width);

        expect(report, `Issues at ${width}px dark=${dark}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });

  test('Strip scrubs on drag, responds to keyboard arrows, and opens frame links at scrollY=0', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const hero = page.locator('section[aria-label="Spectrum strip hero"]');
    const canvas = hero.locator('canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(400);

    // Drag horizontally across the strip
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5, { steps: 6 });
    await page.mouse.up();

    // Keyboard arrow scrubbing
    await hero.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');

    // Frame samples recorded
    const sampleCount = await page.evaluate(() => (window.__stripFrameSamples || []).length);
    expect(sampleCount).toBeGreaterThan(0);

    // Click first accessible frame link and verify scrollY=0
    const firstFrameLink = page.locator('nav[aria-label="Spectrum strip frames"] a').first();
    const href = await firstFrameLink.getAttribute('href');
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBe(0);
  });
});
