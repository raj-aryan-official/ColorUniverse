import { expect, test } from '@playwright/test';

const SCRATCH = '/Users/rajaryan/.gemini/antigravity/brain/6243de26-5b44-40b0-a84d-6be32a064041/scratch';

test.describe('v16: LivePreview across 5 screens, Editor, Inspect, Share URL & Mobile Sheet', () => {
  test('5 screens render in light and dark with >=12px text and no clipped headings', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/studio?p=2F45D9');

    const previewRegion = page.getByRole('region', { name: 'Live product preview' });
    await expect(previewRegion).toBeVisible({ timeout: 10000 });

    const screenSelect = page.getByLabel('Preview screen');
    const themeGroup = page.getByRole('group', { name: 'Preview theme' });

    for (const mode of ['light', 'dark']) {
      await themeGroup.getByRole('button', { name: mode, exact: true }).click();
      for (const scr of ['landing', 'dashboard', 'form', 'table', 'pricing']) {
        await screenSelect.selectOption(scr);
        const check = await previewRegion.evaluate((el) => {
          const tiny = [...el.querySelectorAll('p, span, a, button, th, td, label')]
            .filter((n) => getComputedStyle(n).display !== 'none' && n.getBoundingClientRect().width > 0)
            .find((n) => parseFloat(getComputedStyle(n).fontSize) < 11.5);
          const cut = [...el.querySelectorAll('h1, h2, h3')].find((h) => h.scrollHeight > h.clientHeight + 2);
          return { tiny: tiny?.textContent || null, cut: cut?.textContent || null };
        });
        expect(check.tiny, `Tiny text in ${mode} ${scr}`).toBeNull();
        expect(check.cut, `Cut heading in ${mode} ${scr}`).toBeNull();
      }
      await screenSelect.selectOption('landing');
      await page.screenshot({ path: `${SCRATCH}/v16-studio-${mode}.png` });
    }
  });

  test('Roles, Style, Undo/Redo, Inspect mode, and Share URL (?s=) round-trip', async ({ page, browser }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/studio?p=2F45D9');
    const previewRegion = page.getByRole('region', { name: 'Live product preview' });
    await expect(previewRegion).toBeVisible({ timeout: 10000 });

    // Edit primary role hex -> verify preview updates -> Undo restores
    const primaryInput = page.getByLabel('primary hex', { exact: true });
    await primaryInput.fill('#E63946');
    await expect(previewRegion).toHaveCSS('--lp-primary', '#E63946');

    await page.getByRole('button', { name: 'Undo', exact: true }).last().click();
    await expect(previewRegion).toHaveCSS('--lp-primary', '#2F45D9');
    await page.getByRole('button', { name: 'Redo', exact: true }).last().click();
    await expect(previewRegion).toHaveCSS('--lp-primary', '#E63946');

    // Style tab -> change radius to 24
    await page.getByRole('tab', { name: 'Style' }).click();
    await page.getByRole('button', { name: '24', exact: true }).click();
    await expect(previewRegion).toHaveCSS('--lp-radius', '24px');

    // Wait for URL sync (?s=...) and open in a fresh context
    await page.waitForTimeout(350);
    const sharedUrl = page.url();
    expect(sharedUrl).toContain('s=');

    const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page2 = await ctx2.newPage();
    await page2.goto(sharedUrl);
    const preview2 = page2.getByRole('region', { name: 'Live product preview' });
    await expect(preview2).toHaveCSS('--lp-primary', '#E63946');
    await expect(preview2).toHaveCSS('--lp-radius', '24px');
    await ctx2.close();

    // Inspect mode: click Start trial button in preview -> jumps to Roles tab
    await page.getByRole('button', { name: 'Edit by clicking', exact: true }).click();
    await previewRegion.getByRole('button', { name: 'Start trial' }).click();
    await expect(page.getByRole('tab', { name: 'Roles' })).toHaveAttribute('aria-selected', 'true');
  });

  test('Mobile 390px bottom sheet editor works without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/studio?p=2F45D9');
    await expect(page.getByRole('region', { name: 'Live product preview' })).toBeVisible({ timeout: 10000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Roles' })).toBeVisible();
    await page.screenshot({ path: `${SCRATCH}/v16-studio-mobile.png` });
  });
});
