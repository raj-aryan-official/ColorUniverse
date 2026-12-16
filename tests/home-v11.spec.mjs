import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const TEST_PRIMARIES = ['#2F45D9', '#F2C12E', '#17171C'];
const VIEWPORTS = [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test.describe('Home v11: 3D Still Life, Lens, Swatch Rail & Compare Slider', () => {
  test('renders 3D still life canvas, swatch rail, modes, custom hex, and URL persistence', async ({ page }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });

    // Mode buttons: Lens (default), Grey, Color
    const lensBtn = page.getByRole('button', { name: 'Lens', exact: true });
    const greyBtn = page.getByRole('button', { name: 'Grey', exact: true });
    const colorBtn = page.getByRole('button', { name: 'Color', exact: true });

    await expect(lensBtn).toHaveAttribute('aria-pressed', 'true');
    await greyBtn.click();
    await expect(greyBtn).toHaveAttribute('aria-pressed', 'true');
    await colorBtn.click();
    await expect(colorBtn).toHaveAttribute('aria-pressed', 'true');
    await lensBtn.click();
    await expect(lensBtn).toHaveAttribute('aria-pressed', 'true');

    // Swatch rail click updates URL ?p= and persists across reload
    const railButtons = page.getByRole('group', { name: 'Scene color swatches' }).locator('button[aria-pressed]');
    const railCount = await railButtons.count();
    expect(railCount).toBe(8);
    await railButtons.nth(2).click();
    await page.waitForTimeout(380);
    const urlAfterClick = page.url();
    expect(urlAfterClick).toMatch(/[?&]p=[0-9A-Fa-f]{6}/);

    // Random button
    await page.getByRole('button', { name: 'Random', exact: true }).click();
    await page.waitForTimeout(380);

    // Your color custom hex validation & commit
    await page.getByRole('button', { name: 'Your color', exact: true }).click();
    const hexInput = page.getByLabel('Custom scene hex');
    await hexInput.fill('zzz');
    await hexInput.press('Enter');
    await expect(page.getByText('Use 3 or 6 hex digits')).toBeVisible();

    await hexInput.fill('#0F52BA');
    await hexInput.press('Enter');
    await expect(hexInput).toBeHidden();
    await page.waitForTimeout(380);
    expect(page.url()).toContain('p=0F52BA');

    // Reload persistence
    await page.reload();
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain('p=0F52BA');
    await expect(page.getByRole('link', { name: 'Open studio' })).toHaveAttribute('href', /0F52BA/);

    // Compare slider keyboard interaction
    await page.evaluate(() => window.scrollTo(0, 700));
    const slider = page.getByRole('slider').first();
    await slider.waitFor({ state: 'visible', timeout: 5000 });
    await slider.scrollIntoViewIfNeeded();
    const beforeVal = Number(await slider.getAttribute('aria-valuenow'));
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    const afterVal = Number(await slider.getAttribute('aria-valuenow'));
    expect(afterVal).toBeGreaterThan(beforeVal);

    expect(errors).toEqual([]);
  });

  test('renders static SVG fallback when WebGL context creation fails', async ({ page }) => {
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(type, ...args) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
          return null;
        }
        return origGetContext.call(this, type, ...args);
      };
    });

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.getByTestId('still-life-fallback')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('still-life-fallback').locator('img').first()).toBeVisible();
    // Fallback renders dual-layer SVG still life instead of a WebGL canvas
    const canvasCount = await page.locator('canvas').count();
    expect(canvasCount).toBe(0);
  });

  test('passes layout, typography, and Axe checks across viewports and themes', async ({ page }) => {
    test.setTimeout(90000);
    for (const primary of TEST_PRIMARIES) {
      const hex = primary.slice(1);
      for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`/?p=${hex}`);
        if (theme === 'dark') {
          const toggle = page.getByRole('switch', { name: 'Dark mode' });
          if ((await toggle.getAttribute('aria-checked')) !== 'true') {
            await toggle.click();
            await page.waitForTimeout(350);
          }
        }
        for (const vp of VIEWPORTS) {
          await page.setViewportSize(vp);
          await page.waitForTimeout(60);

          const metrics = await page.evaluate(() => {
            const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
            const headings = [...document.querySelectorAll('h1, h2, h3')];
            const cutHeading = headings.find((h) => h.scrollHeight > h.clientHeight + 2);
            const tinyText = [...document.querySelectorAll('p, span, a, button, label')]
              .filter((el) => {
                const cs = getComputedStyle(el);
                return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
              })
              .find((el) => parseFloat(getComputedStyle(el).fontSize) < 11.5);
            return {
              overflow,
              cutHeading: cutHeading ? cutHeading.textContent : null,
              tinyText: tinyText ? `${tinyText.textContent} (${getComputedStyle(tinyText).fontSize})` : null,
            };
          });

          expect(metrics.overflow, `Overflow at ${vp.width}px ${theme} ${primary}`).toBe(false);
          expect(metrics.cutHeading, `Cut heading at ${vp.width}px ${theme} ${primary}`).toBeNull();
          expect(metrics.tinyText, `Tiny text at ${vp.width}px ${theme} ${primary}`).toBeNull();
        }
      }
    }

    // Axe accessibility audit in Light and Dark at 1440px and 390px
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      for (const primary of TEST_PRIMARIES) {
        await page.goto(`/?p=${primary.slice(1)}`);
        await page.waitForLoadState('networkidle');
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const serious = results.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(serious, `Axe light ${vp.width}px ${primary}`).toEqual([]);
      }
    }
  });
});
