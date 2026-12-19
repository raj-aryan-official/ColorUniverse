import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/colors', '/packs', '/studio?p=2F45D9', '/saved'];

test('light-only UI ignores saved and OS dark preferences across routes', async ({page})=>{
  test.setTimeout(60000);
  await page.emulateMedia({colorScheme:'dark'});
  await page.addInitScript(()=>localStorage.setItem('cu3d-theme','dark'));
  for (const route of [...ROUTES,'/tools']) {
    await page.goto(route);
    await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
    await expect(page.locator('html')).toHaveAttribute('data-theme','light');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#F6F4EE');
    await expect(page.getByRole('switch',{name:/dark mode/i})).toHaveCount(0);
    await expect(page.getByLabel('Preview theme')).toHaveCount(0);
  }
});

test('passes color-contrast in light mode at 390px and 1440px', async ({page}) => {
  test.setTimeout(90000);
  for (const width of [390, 1440]) {
    await page.setViewportSize({width, height:844});
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.getByRole('heading', {level:1})).toBeVisible();
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(600);
      const res = await new AxeBuilder({page}).withRules(['color-contrast']).analyze();
      expect.soft(res.violations, `Contrast violation on ${route} (${width}px)`).toEqual([]);
    }
  }
});
