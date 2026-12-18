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

test.describe('Home v11: Jelly scene, Swatch Rail & Compare Slider', () => {
  test('renders the jelly canvas, swatch rail, custom hex, and URL persistence', async ({ page }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });

    await expect(page.getByRole('group', { name: 'Lens display mode' })).toHaveCount(0);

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

  test('renders a usable static jelly if the 2D context is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(type, ...args) {
        if (type === '2d') {
          return null;
        }
        return origGetContext.call(this, type, ...args);
      };
    });

    await page.goto('/?p=2F45D9');
    await expect(page.locator('h1')).toContainText('Color is what they');
    await expect(page.getByTestId('still-life-fallback')).toBeVisible({ timeout: 10000 });
    await page.getByTestId('still-life-fallback').click();
    await expect(page).not.toHaveURL(/p=2F45D9/);
    const canvasCount = await page.locator('canvas').count();
    expect(canvasCount).toBe(0);
  });

  test('the eyes track the pointer even above the canvas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?p=FF4400');
    const canvas = page.locator('.j-sky canvas');
    await canvas.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const gaze = async (x) => {
      await page.mouse.move(x, 6);
      return canvas.evaluate(async el => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const {width:w, height:h} = el;
        const r = Math.min(h * .38, w * .208);
        const box = el.getContext('2d').getImageData(w/2-r*.6,h/2-r*.3,r*1.2,r*.4);
        let sum = 0, n = 0;
        for(let k=0; k<box.data.length; k+=4) {
          if(box.data[k]<65 && box.data[k+3]>200) {
            sum += (k/4) % box.width;
            n++;
          }
        }
        return sum/n;
      });
    };
    const left = await gaze(10);
    const right = await gaze(page.viewportSize().width-10);
    expect(right-left).toBeGreaterThan(5);
  });

  test('dragging previews a hue and commits it on release', async ({ page }) => {
    await page.goto('/?p=FF4400');
    const canvas = page.locator('.j-sky canvas');
    const rect = await canvas.boundingBox();
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * .75, rect.y + rect.height / 2, { steps: 8 });
    await expect(page).toHaveURL(/p=FF4400/);
    await page.mouse.up();
    await expect(page).not.toHaveURL(/p=FF4400/);
    const chosen = new URL(page.url()).searchParams.get('p');
    expect(chosen).toMatch(/^[0-9A-F]{6}$/);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Open studio' })).toHaveAttribute('href', '/studio?p=' + chosen);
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
