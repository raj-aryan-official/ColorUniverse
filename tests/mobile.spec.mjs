import { expect, test } from '@playwright/test';

test.describe('Mobile UX & Bottom Tab Bar', () => {
  test('Bottom tab bar renders at 390px and More sheet updates copy format', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();

    await mobileNav.getByRole('link', { name: 'Packs' }).click();
    await expect(page).toHaveURL(/\/packs/);

    await page.getByRole('button', { name: 'More' }).click();
    const dialog = page.getByRole('dialog', { name: 'More pages' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Tools' })).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Space' })).toBeVisible();

    await dialog.getByRole('button', { name: 'OKLCH' }).click();
    await expect(dialog.getByRole('button', { name: 'OKLCH' })).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);
  });
});
