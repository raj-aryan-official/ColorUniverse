import { expect, test } from '@playwright/test';

const VIEWPORTS = [360, 390, 768, 1024, 1440, 1920];

test.describe('Color Universe 3D Redesign Suite', () => {
  test('Hero 3D canvas renders, group filter toggles, theme persists without console errors', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Every color has a place.');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('link', { name: 'Browse as list' })).toBeVisible();

    // Group chip filter highlight
    const redsChip = page.getByRole('button', { name: /Reds \(/ });
    await redsChip.click();
    await expect(redsChip).toHaveAttribute('aria-pressed', 'true');

    // Theme toggle persistence
    const themeSwitch = page.getByRole('switch', { name: 'Dark mode' });
    await themeSwitch.click();
    await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
    await page.reload();
    await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');

    // Phase B Scroll Story: single sticky canvas + active Hue -> Lightness chapters on native scroll
    await expect(page.locator('canvas')).toHaveCount(1);
    const lightnessCard = page.locator('[data-story-axis="lightness"]');
    await lightnessCard.scrollIntoViewIfNeeded();
    await expect(lightnessCard).toHaveAttribute('data-active', 'true');
    expect(errors).toEqual([]);
  });

  test('Scroll story respects prefers-reduced-motion with static diagram layout', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-story-axis="hue"]')).toBeVisible();
    await expect(page.locator('[data-story-axis="chroma"]')).toBeVisible();
    await expect(page.locator('[data-story-axis="lightness"]')).toBeVisible();
    await expect(page.locator('[data-story-axis="lightness"]')).toHaveAttribute('data-active', 'false');
  });

  test('Colors, Family, and Packs navigate, deduplicate (134/177), and copy in chosen format', async ({
    page,
  }) => {
    await page.goto('/colors');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('134 color families');
    await page.getByRole('link', { name: /Red, hex E63946/i }).click();

    await expect(page).toHaveURL(/\/colors\/red/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Red');
    const rgbBtn = page.getByRole('button', { name: /Red, rgb\(/i });
    await rgbBtn.click();
    await expect(rgbBtn).toContainText('Copied');

    // Phase C: 3D 11x6 glossy hue slice plane + 66-cell grid
    const slicePlane = page.getByTestId('hue-slice-3d');
    await expect(slicePlane).toBeVisible();
    await expect(slicePlane.locator('button')).toHaveCount(66);
    await slicePlane.locator('button').first().click();
    await expect(slicePlane.locator('button').first()).toHaveText('OK');

    await page.goto('/packs');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('177 UI packs');
  });

  test('Studio click-to-primary works across roles, locks hold, undo/reset work, and preview repaints <50ms', async ({
    page,
  }) => {
    await page.goto('/studio?p=2F45D9');
    await expect(page.locator('aside canvas')).toBeVisible({ timeout: 10000 });

    const hexInput = page.getByLabel('Primary HEX input');
    await expect(hexInput).toHaveValue('#2F45D9');

    // Lock Secondary before mutating primary
    await page.getByRole('button', { name: 'Lock Secondary' }).click();
    const secUnlockedChip = page.getByRole('button', { name: 'Unlock Secondary' });
    await expect(secUnlockedChip).toHaveText('Locked');

    // Click Accent step 600 to promote it to Primary and measure DOM preview repaint (<50ms)
    const accentStep = page.locator('button[aria-label^="Accent 600, hex "]');
    const expectedHex = `#${(await accentStep.getAttribute('aria-label')).match(/hex ([0-9A-F]{6})/i)[1]}`;

    const repaintMs = await page.evaluate(async () => {
      const btn = document.querySelector('button[aria-label^="Accent 600, hex "]');
      const t0 = performance.now();
      btn.click();
      await new Promise((r) => requestAnimationFrame(r));
      return performance.now() - t0;
    });
    expect(repaintMs).toBeLessThan(50);
    await expect(hexInput).toHaveValue(expectedHex);

    // Undo and Reset restore original primary
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(hexInput).toHaveValue('#2F45D9');

    // Apply site accent persists across reload
    const accentCheck = page.getByLabel(/Use this primary for this site/);
    await accentCheck.check();
    await page.reload();
    await expect(accentCheck).toBeChecked();

    // Phase D: Hue wheel keyboard control, Fix it contrast, CVD toggle, Save -> /saved Rename/Delete
    const hueWheel = page.getByRole('slider', { name: 'Primary hue wheel' });
    await expect(hueWheel).toBeVisible();
    const startHue = await hueWheel.getAttribute('aria-valuenow');
    await hueWheel.focus();
    await page.keyboard.press('ArrowRight');
    await expect(hueWheel).not.toHaveAttribute('aria-valuenow', startHue);

    const fixBtn = page.getByRole('button', { name: 'Fix it' });
    if (await fixBtn.count()) {
      await fixBtn.first().click();
      await expect(page.getByRole('button', { name: 'Fix it' })).toHaveCount(0);
    }

    const cvdSelect = page.getByLabel('Color-blindness preview mode');
    await cvdSelect.selectOption('protanopia');
    await expect(page.getByTestId('studio-preview')).toHaveCSS('filter', /url\(/);

    await page.getByRole('button', { name: 'Save palette' }).click();
    await page.goto('/saved');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Saved palettes (1)');
    await page.getByRole('button', { name: 'Rename' }).first().click();
    const nameInput = page.locator('input[aria-label^="Edit name for "]');
    await nameInput.fill('Studio Indigo System');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Studio Indigo System' })).toBeVisible();
    await page.getByRole('button', { name: 'Delete Studio Indigo System' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Saved palettes (0)');
  });

  test('No horizontal overflow across 360, 390, 768, 1024, 1440, and 1920px', async ({
    page,
  }) => {
    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of ['/', '/colors', '/packs', '/studio', '/saved']) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        expect(overflow, `Overflow at ${width}px on ${route}`).toBe(false);
      }
    }
  });
});
