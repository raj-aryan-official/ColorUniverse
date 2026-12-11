import { expect, test } from '@playwright/test';

const WIDTHS = [360, 390, 768, 1440];

test.describe('Home v7 Scrolltide Suite', () => {
  test('No overflow, no cut headings, no text < 12px, and no blue outline at 360/390/768/1440 in Light & Dark', async ({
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
        await page.waitForTimeout(200);

        const report = await page.evaluate((vw) => {
          const issues = [];
          if (document.documentElement.scrollWidth > vw + 1) {
            issues.push(`HORIZONTAL_OVERFLOW(${document.documentElement.scrollWidth} > ${vw})`);
          }
          const active = document.activeElement;
          if (active && active !== document.body && getComputedStyle(active).outlineStyle !== 'none') {
            issues.push(`UNEXPECTED_FOCUS_OUTLINE(${active.tagName})`);
          }
          for (const h of document.querySelectorAll('h1, h2, h3')) {
            const st = getComputedStyle(h);
            if (st.display === 'none' || h.offsetParent === null) continue;
            if (h.scrollHeight > h.clientHeight + 2) {
              issues.push(`CUT_HEADING(${h.tagName}: ${h.scrollHeight} > ${h.clientHeight})`);
            }
          }
          for (const el of document.querySelectorAll('main p, main a, main button, main span, header a, header button')) {
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || el.offsetParent === null) continue;
            if (el.closest('[aria-hidden="true"]')) continue;
            const fs = parseFloat(st.fontSize);
            if (fs < 11.9 && el.textContent?.trim()) {
              issues.push(`SMALL_TEXT(${fs}px): ${el.textContent.trim().slice(0, 24)}`);
            }
          }
          return issues;
        }, width);

        expect(report, `Issues at ${width}px dark=${dark}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });

  test('Hero shader, Packs filter, Split-Flap board, Bento recolor, and Closing CTA work', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find the color. Build the palette. Ship it.');
    await expect(page.locator('section[aria-label="Hero"] canvas')).toHaveCount(1);

    // Filter packs by Blues
    await page.getByRole('group', { name: 'Filter packs by hue group' }).getByRole('button', { name: 'Blues' }).click();
    await expect(page.getByRole('group', { name: 'Filter packs by hue group' }).getByRole('button', { name: 'Blues' })).toHaveAttribute('aria-pressed', 'true');

    // Split-Flap board step recolors active primary
    await page.getByRole('region', { name: 'Colors split-flap board' }).getByRole('button', { name: '600' }).click();
    // Bento recolor step
    await page.getByRole('region', { name: 'How it works bento' }).getByRole('button', { name: '700' }).click();

    // Closing CTA hex input & copy
    const hexInput = page.getByLabel('Primary hex color');
    await hexInput.fill('#E63946');
    await page.getByRole('region', { name: 'Start with one color' }).getByRole('button', { name: 'Copy' }).click();
    await expect(page.locator('[role="status"]').filter({ hasText: 'Copied' })).toBeVisible();
  });
});
