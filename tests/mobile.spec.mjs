import { expect, test } from '@playwright/test';

test.describe('Prompt 4 Mobile UX, Bottom Tab Bar & Settings Sheet', () => {
  test('Bottom tab bar renders at 390px and Settings sheet updates copy format & density', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();

    await mobileNav.getByRole('link', { name: 'Packs' }).click();
    await expect(page).toHaveURL(/\/packs/);

    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('dialog', { name: 'More pages' })).toBeVisible();
    await page.getByRole('button', { name: 'Settings' }).click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Default copy format').selectOption('oklch');
    await dialog.getByRole('button', { name: 'compact' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);
  });
});
