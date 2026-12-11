import { expect, test } from '@playwright/test';

test.describe('Mobile UX & Menu Drawer', () => {
  test('Mobile menu drawer renders 4 links + Start with a color at 390px and Studio updates copy format', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Open menu' }).click();
    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.locator('a')).toHaveCount(4);

    await mobileNav.getByRole('link', { name: 'Studio' }).click();
    await expect(page).toHaveURL(/\/studio/);
    await expect(mobileNav).toHaveCount(0);

    const fmtGroup = page.getByRole('group', { name: 'Studio copy format' });
    await fmtGroup.getByRole('button', { name: 'OKLCH' }).click();
    await expect(fmtGroup.getByRole('button', { name: 'OKLCH' })).toHaveAttribute('aria-pressed', 'true');
  });
});
