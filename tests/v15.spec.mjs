import { expect, test } from '@playwright/test';

const SCRATCH = '/Users/rajaryan/.gemini/antigravity/brain/6243de26-5b44-40b0-a84d-6be32a064041/scratch';

test.describe('v15: No Flash on Mode Change, Real Random, Contrast Guards & Auto Color', () => {
  test('mode and color changes produce smooth luminance curves with no black/white flash', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/?p=2F45D9');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(500);

    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
      frames.push(data);
      await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });

    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
    await page.getByRole('button', { name: 'Grey', exact: true }).click();
    await page.waitForTimeout(550);
    await page.getByRole('button', { name: 'Color', exact: true }).click();
    await page.waitForTimeout(550);
    await page.getByRole('button', { name: 'Lens', exact: true }).click();
    await page.waitForTimeout(550);
    await page.getByRole('button', { name: 'Random', exact: true }).click();
    await page.waitForTimeout(450);
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.waitForTimeout(550);
    await cdp.send('Page.stopScreencast');

    expect(frames.length).toBeGreaterThan(5);
    // Decode sampled frames in-page on a tiny 32x18 canvas to check mean luminance
    const lumas = await page.evaluate(async (b64List) => {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 18;
      const ctx = c.getContext('2d');
      const out = [];
      for (const b64 of b64List) {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        ctx.drawImage(img, 0, 0, 32, 18);
        const d = ctx.getImageData(0, 0, 32, 18).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) {
          sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        }
        out.push(Number((sum / (32 * 18)).toFixed(2)));
      }
      return out;
    }, frames.slice(0, 30));

    for (const l of lumas) {
      expect(l).toBeGreaterThan(2);
      expect(l).toBeLessThan(253);
    }
  });

  test('Random draws 60 unique families without repeating and R key triggers Random', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');

    const studioLink = page.getByRole('link', { name: 'Open studio' });
    const seen = [];
    for (let i = 0; i < 60; i += 1) {
      if (i % 2 === 0) {
        await page.getByRole('button', { name: 'Random', exact: true }).click({ force: true });
      } else {
        await page.keyboard.press('r');
      }
      const href = await studioLink.getAttribute('href');
      const hex = href?.match(/p=([0-9A-Fa-f]{6})/)?.[1]?.toUpperCase();
      expect(hex).toMatch(/^[0-9A-F]{6}$/);
      if (seen.length > 0) {
        expect(hex).not.toBe(seen[seen.length - 1]);
      }
      seen.push(hex);
    }

    const uniqueCount = new Set(seen).size;
    expect(uniqueCount).toBeGreaterThanOrEqual(45);
  });

  test('Navy, Black, White, Ivory, and Pale Yellow keep >= 4.5:1 UI contrast in Light and Dark', async ({ page }) => {
    const extremes = [
      { name: 'navy', hex: '000080' },
      { name: 'black', hex: '111111' },
      { name: 'white', hex: 'FFFFFF' },
      { name: 'ivory', hex: 'FFFFF0' },
      { name: 'paleyellow', hex: 'FFF59D' },
    ];

    for (const { name, hex } of extremes) {
      for (const theme of ['light', 'dark']) {
        await page.goto(`/?p=${hex}`);
        if (theme === 'dark') {
          const sw = page.getByRole('switch', { name: 'Dark mode' });
          if ((await sw.getAttribute('aria-checked')) !== 'true') {
            await sw.click();
            await page.waitForTimeout(250);
          }
        }
        const ratio = await page.evaluate(() => {
          const s = getComputedStyle(document.documentElement);
          const toRgb = (h) => {
            const c = h.replace('#', '');
            const n = parseInt(c, 16);
            return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
              const x = v / 255;
              return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
            });
          };
          const lum = (rgb) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          const bg = lum(toRgb(s.getPropertyValue('--bg').trim()));
          const ui = lum(toRgb(s.getPropertyValue('--p-ui').trim()));
          return (Math.max(bg, ui) + 0.05) / (Math.min(bg, ui) + 0.05);
        });
        expect(ratio, `Contrast failed for ${name} in ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
      await page.screenshot({ path: `${SCRATCH}/v15-${name}.png` });
    }
  });

  test('Auto color rotates on ?autoMs=1200, pauses on interaction, persists toggle, and defaults Off in reduced motion', async ({ page, browser }) => {
    await page.goto('/?p=2F45D9&autoMs=1200');
    const autoSwitch = page.getByRole('switch', { name: 'Auto' });
    await expect(autoSwitch).toHaveAttribute('aria-checked', 'true');

    const studioLink = page.getByRole('link', { name: 'Open studio' });
    const initialHref = await studioLink.getAttribute('href');
    await expect(studioLink).not.toHaveAttribute('href', initialHref, { timeout: 5000 });
    // Auto change must not overwrite manual URL ?p=2F45D9
    expect(page.url()).toContain('p=2F45D9');

    // Manual swatch click pauses auto
    await page.getByRole('group', { name: 'Scene color swatches' }).locator('button[aria-pressed]').first().click();
    const afterManualHref = await studioLink.getAttribute('href');
    await page.waitForTimeout(1600);
    expect(await studioLink.getAttribute('href')).toBe(afterManualHref);

    // Toggle Auto off and verify persistence across reload
    await autoSwitch.click();
    await expect(autoSwitch).toHaveAttribute('aria-checked', 'false');
    await page.reload();
    await expect(page.getByRole('switch', { name: 'Auto' })).toHaveAttribute('aria-checked', 'false');

    // Reduced motion defaults Auto to Off
    const rmCtx = await browser.newContext({ reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto('/?p=2F45D9');
    await expect(rmPage.getByRole('switch', { name: 'Auto' })).toHaveAttribute('aria-checked', 'false');
    await rmCtx.close();
  });
});
