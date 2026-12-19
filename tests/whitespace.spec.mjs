import { expect, test } from '@playwright/test';

const WIDTHS = [390, 768, 1024, 1440, 1920];

test.describe('Home Whitespace Audit', () => {
  test('Featured pack cards fit each viewport without collapsed tiles', async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.locator('.j-stop').nth(2).evaluate(el=>el.scrollIntoView({block:'center'}));
      await expect(page.locator('section[aria-label="UI packs"] .grid a').first()).toBeVisible();

      const issues = await page.evaluate((vw) => {
        const grid = document.querySelector('section[aria-label="UI packs"] .grid');
        if (!grid) return ['Missing main Home grid'];
        const children = Array.from(grid.children).filter(el=>el.getClientRects().length).map((el) => {
          const r = el.getBoundingClientRect();
          return { label: el.getAttribute('aria-label') || el.tagName, top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
        });

        const errs = [];
        if(children.length !== (vw<640 ? 1 : 6)) errs.push('Unexpected number of visible pack cards');
        for (const c of children) {
          if (c.height < 40 || c.width < 40) {
            errs.push(`Collapsed tile ${c.label}: ${c.width}x${c.height}`);
          }
          if (c.right > vw + 2) {
            errs.push(`Tile overflows viewport ${c.label}: right=${c.right} > ${vw}`);
          }
        }
        return errs;
      }, width);

      expect(issues, `Whitespace issues at ${width}px`).toEqual([]);
    }
  });
});
