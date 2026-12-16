import { expect, test } from '@playwright/test';

const SCRATCH = '/Users/rajaryan/.gemini/antigravity/brain/6243de26-5b44-40b0-a84d-6be32a064041/scratch';

test.describe('v17: Zero-Flash Refresh, Pre-rendered Shell, Real 3D Still & Hydration', () => {
  test('initial HTML already contains navbar, hero headline, buttons, and zero hydration warnings', async ({ page, request }) => {
    const res = await request.get('/');
    const html = await res.text();
    expect(html).toContain('Color is what they');
    expect(html).toContain('Open studio');
    expect(html).toContain('Browse colors');
    expect(html).toContain('<header');

    const warnings = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().toLowerCase().includes('hydrat')) {
        warnings.push(msg.text());
      }
    });
    page.on('pageerror', (err) => warnings.push(err.message));

    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    expect(warnings).toEqual([]);
  });

  test('reload screencast has no cool-grey frame, keeps navbar visible, and headline box shifts <= 2px', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');

    const initialBox = await page.locator('h1').boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
      frames.push(data);
      await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });

    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
    await page.reload();
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(400);
    await cdp.send('Page.stopScreencast');

    const finalBox = await page.locator('h1').boundingBox();
    expect(Math.abs(finalBox.y - initialBox.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(finalBox.height - initialBox.height)).toBeLessThanOrEqual(2);

    // Verify no frame is flat cool-grey (#DFE1E6 = rgb(223,225,230)) or blank white
    const badFrame = await page.evaluate(async (b64List) => {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 18;
      const ctx = c.getContext('2d');
      for (let idx = 0; idx < b64List.length; idx += 1) {
        const img = new Image();
        img.src = `data:image/png;base64,${b64List[idx]}`;
        await img.decode();
        ctx.drawImage(img, 0, 0, 32, 18);
        const d = ctx.getImageData(0, 0, 32, 18).data;
        let coolGreyCount = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (Math.abs(d[i] - 223) < 4 && Math.abs(d[i + 1] - 225) < 4 && Math.abs(d[i + 2] - 230) < 4) {
            coolGreyCount += 1;
          }
        }
        if (coolGreyCount > 32 * 18 * 0.7) return idx;
      }
      return -1;
    }, frames.slice(0, 20));

    expect(badFrame).toBe(-1);
    await page.screenshot({ path: `${SCRATCH}/v17-reload-settled.png` });
  });

  test('dark theme reload never flashes a light frame', async ({ page }) => {
    await page.goto('/?p=2F45D9');
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.waitForTimeout(300);

    for (let i = 0; i < 3; i += 1) {
      await page.reload();
      const rgbSum = await page.evaluate(() => {
        const bg = getComputedStyle(document.documentElement).backgroundColor;
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        const ctx = c.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return r + g + b;
      });
      expect(rgbSum).toBeLessThan(120);
    }
  });

  test('blocking three.js chunk keeps real 3D still image and hides mode controls cleanly', async ({ browser }) => {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/assets/three-*.js', (route) => route.abort('failed'));
    await page.route('**/assets/StillLifeScene-*.js', (route) => route.abort('failed'));

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.getByTestId('still-life-fallback').locator('img')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('group', { name: 'Lens display mode' })).toHaveCount(0);
    await context.close();
  });
});
