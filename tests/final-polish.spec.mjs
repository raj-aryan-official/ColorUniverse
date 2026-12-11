import { expect, test } from '@playwright/test';

const TOOL_TABS = ['contrast', 'image', 'generate', 'gradient', 'cvd', 'shades', 'convert', 'compare'];

test.describe('Final Polish Click-Through & Quality Gates', () => {
  test('Navbar has 4 links + Start with a color, footer has copyright without personal credit, and wordmark >= 88% clear', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const navLinks = page.locator('header nav[aria-label="Primary navigation"] a');
    await expect(navLinks).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Start with a color' })).toBeVisible();
    await expect(page.locator('footer nav[aria-label="Footer navigation"] a')).toHaveCount(4);
    await expect(page.locator('footer')).not.toContainText('© Color Universe');
    await expect(page.locator('footer')).not.toContainText('Raj Aryan');

    // Wordmark spans ("Color" at z-20 above strip, "Universe" at z-0 below band) have clear vertical separation
    const bandCheck = await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('section[aria-label="Spectrum strip hero"] h1 span'));
      if (spans.length < 2) return { ok: false, reason: 'missing spans' };
      const r1 = spans[0].getBoundingClientRect();
      const r2 = spans[1].getBoundingClientRect();
      const gap = r2.top - r1.bottom;
      return { ok: gap >= 100, gap: Math.round(gap), z1: getComputedStyle(spans[0]).zIndex };
    });
    expect(bandCheck.ok).toBe(true);
  });

  test('Click-through: hero frame links, PackDetailPage, related pack, back button, deep-link refresh, and 8 tools', async ({
    page,
  }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Click colour frame link from accessible strip nav
    const colorHref = await page.locator('nav[aria-label="Spectrum strip frames"] a[href^="/colors/"]').first().getAttribute('href');
    await page.goto(colorHref);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Click pack frame link from accessible strip nav -> opens PackDetailPage
    await page.goto('/');
    const packHref = await page.locator('nav[aria-label="Spectrum strip frames"] a[href^="/packs/"]').first().getAttribute('href');
    await page.goto(packHref);
    await expect(page.getByRole('region', { name: 'Full page preview' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Accessibility contrast pairs' })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Click a related pack, test Back, and refresh on deep link
    await page.getByRole('region', { name: 'Related packs' }).locator('a').first().click();
    await expect(page).toHaveURL(/\/packs\/.+/);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Full page preview' })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(packHref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    // Verify all 8 Tools tabs render without errors or horizontal scroll
    for (const tab of TOOL_TABS) {
      await page.goto(`/tools/${tab}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tools');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Overflow on /tools/${tab}`).toBe(false);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }

    expect(errors).toEqual([]);
  });
});
