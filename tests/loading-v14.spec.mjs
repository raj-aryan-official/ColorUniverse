import { expect, test } from '@playwright/test';

const SCRATCH = '/Users/rajaryan/.gemini/antigravity/brain/6243de26-5b44-40b0-a84d-6be32a064041/scratch';

test.describe('Loading v14: Lazy Loading, Skeletons, Prefetch, Throttling & Error Recovery', () => {
  test('throttled route switch shows skeleton with aria-busy, low CLS, and loads cleanly', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
      latency: 150,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    // Delay ToolsPage chunk by 600ms (not prefetched on idle) so skeleton is guaranteed visible during switch
    await page.route('**/assets/ToolsPage-*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 600));
      await route.continue();
    });

    await page.addInitScript(() => {
      window.__cuCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cuCls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await page.evaluate(() => {
      window.__cuCls = 0;
    });

    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Tools' }).click();
    const busyRegion = page.locator('[aria-busy="true"]').first();
    await expect(busyRegion).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(160);
    await page.screenshot({ path: `${SCRATCH}/v14-skeleton-tools.png` });

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: `${SCRATCH}/v14-loaded-tools.png` });

    const cls = await page.evaluate(() => window.__cuCls);
    expect(cls).toBeLessThan(0.02);
  });

  test('prefetch on 80ms hover requests route chunk before click, and warm switch skips skeleton', async ({ page }) => {
    const requested = [];
    page.on('request', (req) => {
      if (req.url().includes('/assets/PacksPage-')) requested.push(req.url());
    });

    await page.goto('/?p=2F45D9');
    const packsLink = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Packs' });
    await packsLink.hover();
    await page.waitForTimeout(180);
    expect(requested.length).toBeGreaterThan(0);

    await packsLink.click();
    await expect(page.getByRole('heading', { name: /UI packs/i })).toBeVisible({ timeout: 5000 });

    // Warm cache switch back and forth should not show skeleton
    const colorsLink = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Colors' });
    await colorsLink.click();
    await expect(page.getByRole('heading', { name: /color families/i })).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  });

  test('chunk load failure shows skeleton error state with working Try again button', async ({ browser }) => {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    let blockTools = true;
    await page.route('**/assets/ToolsPage-*.js', (route) => {
      if (blockTools) return route.abort('failed');
      return route.continue();
    });

    await page.goto('/?p=2F45D9');
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Tools' }).click();
    await expect(page.getByText('This page did not load.')).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: `${SCRATCH}/v14-error-tools.png` });

    blockTools = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 5000 });
    await context.close();
  });

  test('reduced motion disables shimmer pseudo-element', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/assets/StudioPage-*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 400));
      await route.continue();
    });

    await page.goto('/?p=2F45D9');
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Studio' }).click();
    const sk = page.locator('.cu-sk').first();
    await expect(sk).toBeVisible({ timeout: 5000 });
    const afterStyle = await sk.evaluate((el) => {
      const s = getComputedStyle(el, '::after');
      return { display: s.display, animationName: s.animationName };
    });
    expect(['none', '']).toContain(afterStyle.display);
    expect(['none', '']).toContain(afterStyle.animationName);
  });
});
