import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const screenshotPath = name => test.info().outputPath(name);

test.describe('v18: Rebalanced Navbar, Search Button & Command Palette', () => {
  test('navbar removes Start with a color, centers 4 links, adapts Search button across widths, and checks platform keycaps', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.getByText('Start with a color')).toHaveCount(0);
    const navLinks = page.locator('header nav[aria-label="Primary navigation"] a');
    await expect(navLinks).toHaveCount(4);

    const searchBtn = page.getByTestId('cmd-k-trigger');
    await expect(searchBtn).toBeVisible();
    await expect(searchBtn).toHaveCSS('width', /23[26]px/);
    const box1440 = await searchBtn.evaluate(el=>({width:el.offsetWidth,height:el.offsetHeight}));
    expect(Math.round(box1440.width)).toBeGreaterThanOrEqual(220);
    expect(Math.round(box1440.height)).toBeGreaterThanOrEqual(40);
    await page.screenshot({ path: screenshotPath(`v18-navbar-1440.png`) });

    // Tablet 768px: 40x40 icon-only Search
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(searchBtn).toHaveCSS('width', '40px');
    const box768 = await searchBtn.evaluate(el=>({width:el.offsetWidth,height:el.offsetHeight}));
    expect(Math.round(box768.width)).toBeGreaterThanOrEqual(40);
    expect(Math.round(box768.height)).toBeGreaterThanOrEqual(40);

    // 320px width: zero horizontal overflow
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    // Mock Windows platform -> Ctrl + K keycaps
    const winPage = await page.context().newPage();
    await winPage.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { value: 'Win32', configurable: true });
      Object.defineProperty(navigator, 'userAgentData', { value: undefined, configurable: true });
    });
    await winPage.setViewportSize({ width: 1440, height: 900 });
    await winPage.goto('/');
    await expect(winPage.getByTestId('cmd-k-trigger')).toContainText('Ctrl');
    await winPage.close();
  });

  test('keyboard shortcuts, fuzzy search, hex match, gibberish fallback, Shift+Enter primary, and Axe audit', async ({ page }) => {
    test.setTimeout(60000);
    page.on('pageerror', (err) => console.error('PAGEERROR:', err));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(200);

    // Open with '/' and verify focus trap + Esc closes back to Search button
    await page.keyboard.press('/');
    const dialog = page.getByRole('dialog', { name: 'Search' });
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: screenshotPath(`v18-search-empty.png`) });

    // Axe audit with dialog open
    const axeOpen = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axeOpen.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // Fuzzy typo search: sapphir -> Sapphire (or nearest)
    const input = page.getByRole('combobox', { name: 'Search colors, packs, tools' });
    await input.fill('sapphir');
    await expect(dialog.getByRole('option').first()).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: screenshotPath(`v18-search-results.png`) });

    // Shift+Enter on a color result applies it as primary without navigating
    await input.press('Shift+Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/\?p=0F52BA$/);

    // Re-open with Cmd/Ctrl+K, test hex match: #3F78D6 -> Use #3F78D6 as primary
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await input.fill('#3F78D6');
    await expect(dialog.getByText('Use #3F78D6 as primary')).toBeVisible();

    // Gibberish: shows Nothing matches + nearest colors
    await input.fill('qzxzqzx');
    await expect(dialog.getByText(/Nothing matches/)).toBeVisible();
    await expect(dialog.getByRole('option').first()).toBeVisible();
    await page.screenshot({ path: screenshotPath(`v18-search-noresults.png`) });

    // Esc closes and returns focus to Search button
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('cmd-k-trigger')).toBeFocused();

    // Open with Cmd/Ctrl+K, search 'contrast checker', press Enter -> navigates to /tools/contrast at scrollY 0
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('contrast checker');
    await expect(dialog.getByRole('option', { name: /Contrast checker/i }).first()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/tools\/contrast/);
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBe(0);
  });

  test('mobile 390px navbar with dark OS preference + full-screen search sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('html')).toHaveAttribute('data-theme','light');
    await page.screenshot({ path: screenshotPath(`v18-navbar-390-dark.png`) });

    await page.getByTestId('cmd-k-trigger').click();
    const dialog = page.getByRole('dialog', { name: 'Search' });
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: screenshotPath(`v18-search-390-dark.png`) });
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });
});
