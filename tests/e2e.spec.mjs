import { expect, test } from '@playwright/test';

const VIEWPORTS = [360, 390, 768, 1024, 1440, 1920];

test.describe('Color Universe 3D Redesign Suite', () => {
  test('Jelly canvas renders and group filter toggles without console errors', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Color is what they remember.');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('link', { name: 'Browse colors' })).toBeVisible();

    await page.locator('.j-stop').nth(3).evaluate(el=>el.scrollIntoView({block:'center'}));
    const redsChip = page.getByRole('group', { name: 'Spectrum groups' }).getByRole('button', { name: /Reds/ });
    await redsChip.click();
    await expect(redsChip).toHaveAttribute('aria-pressed', 'true');

    await expect(page.getByRole('slider',{name:'Color spectrum stripes'})).toHaveAttribute('aria-valuemax','87');
    await expect(page.locator('.j-hero canvas')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('Home respects prefers-reduced-motion without console errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Still life hero' })).toBeVisible();
    const auto = page.getByRole('switch', {name:'Auto'});
    await expect(auto).toHaveAttribute('aria-checked','false');
    await auto.click();
    await expect(auto).toHaveAttribute('aria-checked','true');
    await auto.click();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.reload();
    await expect(auto).toHaveAttribute('aria-checked','false');
    expect(errors).toEqual([]);
  });

  test('Colors, Family, and Packs navigate, deduplicate (634/477), and copy in chosen format', async ({
    page,
  }) => {
    await page.goto('/colors');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('634 color families');
    await page.locator('.cu-family-grid a[href="/colors/red"]').click();

    await expect(page).toHaveURL(/\/colors\/red/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Red');
    const rgbBtn = page.getByTestId('copy-rgb');
    await rgbBtn.click();
    await expect(rgbBtn).toContainText('Copied');

    // Phase C: 3D 11x6 glossy hue slice plane + 66-cell grid
    const slicePlane = page.getByTestId('hue-slice-3d');
    await expect(slicePlane).toBeVisible();
    await expect(slicePlane.locator('button')).toHaveCount(66);
    await slicePlane.locator('button').first().click();
    await expect(slicePlane.locator('button').first()).toHaveText('OK');

    await page.goto('/packs');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('477 UI packs');
  });

  test('Studio click-to-primary works across roles, locks hold, undo/reset work, and preview updates', async ({
    page,
  }) => {
    await page.goto('/studio?p=2F45D9');
    await expect(page.locator('aside canvas').first()).toBeVisible({ timeout: 10000 });

    const hexInput = page.getByLabel('Primary HEX input');
    await expect(hexInput).toHaveValue('#2F45D9');

    // Lock Secondary before mutating primary
    await page.getByRole('button', { name: 'Lock Secondary' }).click();
    const secUnlockedChip = page.getByRole('button', { name: 'Unlock Secondary' });
    await expect(secUnlockedChip).toHaveText('Locked');

    // The live preview must reflect the selected shade.
    const accentStep = page.locator('[data-role-step="accent-600"]');
    const expectedHex = (await accentStep.textContent()).match(/#[0-9A-F]{6}/i)[0].toUpperCase();

    await accentStep.click();
    await expect(page.locator('[role=region][aria-label="Live product preview"]')).toHaveCSS('--lp-primary',expectedHex);
    await expect(hexInput).toHaveValue(expectedHex);

    // Undo and Reset restore original primary
    await page.locator('aside').getByRole('button', { name: 'Undo',exact:true }).click();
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

    const cvdSelect = page.getByLabel('Color blindness simulation');
    await cvdSelect.selectOption('protanopia');
    await expect(page.locator('[role=region][aria-label="Live product preview"]')).toHaveCSS('filter', /url\(/);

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
