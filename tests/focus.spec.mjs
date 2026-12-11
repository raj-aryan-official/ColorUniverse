import { expect, test } from '@playwright/test';

test.describe('Prompt v5: Blue-Line Focus Fix, Header & True-Color 3D Hero', () => {
  test('No focus ring on initial load or h1 after navigation; Tab reveals focus ring on controls', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // (a) Initial load never focuses h1/main and shows no outline
    const initialState = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(initialState.tag).not.toBe('H1');
    expect(initialState.tag).not.toBe('MAIN');
    expect(initialState.outline).toBe('none');

    // (b) Client-side navigation moves focus to h1 with outlineStyle === 'none'
    await page.getByRole('link', { name: 'Browse as a list' }).click();
    await expect(page).toHaveURL(/\/colors/);
    await page.waitForTimeout(500);
    const navFocus = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(navFocus.tag).toBe('H1');
    expect(navFocus.outline).toBe('none');

    // (c) Pressing Tab moves focus to an interactive control with visible focus ring
    await page.keyboard.press('Tab');
    const tabFocus = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(['A', 'BUTTON', 'INPUT', 'SELECT']).toContain(tabFocus.tag);
    expect(tabFocus.outline).not.toBe('none');
  });

  test('Desktop header is 64px with Tools menu; Mobile top bar is 56px with More sheet', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 844 });
    await page.goto('/');
    const desktopHeaderH = await page.locator('header').evaluate((el) => el.getBoundingClientRect().height);
    expect(Math.round(desktopHeaderH)).toBeLessThanOrEqual(66);

    await page.getByRole('button', { name: /Tools/ }).click();
    await expect(page.getByRole('region', { name: 'Tools menu' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', { name: 'Tools menu' })).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileHeaderH = await page.locator('header').evaluate((el) => el.getBoundingClientRect().height);
    expect(Math.round(mobileHeaderH)).toBeLessThanOrEqual(58);

    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('dialog', { name: 'More pages' })).toBeVisible();
  });

  test('3D hero stage renders vivid sRGB canvas without pale background blobs', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(700);

    // Sample rendered canvas pixels to confirm non-empty, colorful sRGB output
    const stats = await canvas.evaluate((c) => {
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return { ok: false };
      const w = c.width;
      const h = c.height;
      const buf = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      let saturatedCount = 0;
      for (let i = 0; i < buf.length; i += 16) {
        const max = Math.max(buf[i], buf[i + 1], buf[i + 2]);
        const min = Math.min(buf[i], buf[i + 1], buf[i + 2]);
        if (buf[i + 3] > 200 && max - min > 45) saturatedCount += 1;
      }
      return { ok: true, saturatedCount };
    });
    expect(stats.ok).toBe(true);
    expect(stats.saturatedCount).toBeGreaterThan(20);
  });
});
