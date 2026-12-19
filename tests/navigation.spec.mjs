import { expect, test } from '@playwright/test';

test.describe('Part 1 Navigation, Scroll Restoration & 404', () => {
  test('navigating resets scrollY to 0, Back restores scroll + URL filter, and 404 renders', async ({
    page,
  }) => {
    test.setTimeout(60000);
    // 1. Scroll down on Home, click to /colors -> scrollY === 0
    await page.goto('/');
    await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.locator('header').getByRole('link', { name: 'Colors' }).click();
    await expect(page).toHaveURL(/\/colors/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('634 color families');
    await page.waitForTimeout(200);
    const yAfterNav = await page.evaluate(() => window.scrollY);
    expect(yAfterNav).toBe(0);

    // 2. Filter Blues, scroll down, open a card, go Back -> restores scroll within 4px + filter
    await page.getByRole('button', { name: /Blues \(/ }).click();
    await expect(page).toHaveURL(/group=Blues/);
    await expect(page.locator('.cu-family-grid a')).toHaveCount(84);
    const card = page.locator('.cu-family-grid a').nth(12);
    await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(card).toBeInViewport();
    await card.evaluate(el=>el.addEventListener('click',()=>{
      sessionStorage.setItem('atClick',String(window.scrollY));
    },{once:true,capture:true}));
    await card.click();
    await expect(page).toHaveURL(/\/colors\/.+/);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL(/group=Blues/);
    await page.waitForTimeout(700);
    const yRestored = await page.evaluate(() => window.scrollY);
    const yBeforeDetail = await page.evaluate(()=>Number(sessionStorage.getItem('atClick')));
    expect(yBeforeDetail).toBeGreaterThan(0);
    expect(Math.abs(yRestored - yBeforeDetail)).toBeLessThanOrEqual(4);
    await expect(page.getByRole('button', { name: /Blues \(/ })).toHaveAttribute('aria-pressed', 'true');

    // 3. Unknown route renders 404 page with link home
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
