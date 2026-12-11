import { expect, test } from '@playwright/test';

test.describe('Mobile UX & Menu Drawer', () => {
  test('Mobile menu drawer renders at 390px and updates copy format', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Open menu' }).click();
    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();

    await page.getByRole('group', { name: 'Copy format mobile' }).getByRole('button', { name: 'OKLCH' }).click();
    await expect(page.getByRole('group', { name: 'Copy format mobile' }).getByRole('button', { name: 'OKLCH' })).toHaveAttribute('aria-pressed', 'true');

    await mobileNav.getByRole('link', { name: 'Packs' }).click();
    await expect(page).toHaveURL(/\/packs/);
  });
});
