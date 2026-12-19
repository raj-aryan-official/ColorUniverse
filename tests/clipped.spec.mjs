import { expect, test } from '@playwright/test';

const WIDTHS = [320, 360, 390, 412, 768, 1024, 1440, 1920];
const ROUTES = ['/', '/colors', '/packs', '/studio?p=2F45D9', '/saved'];

test.describe('Responsive text and light-only controls', () => {
  test('No clipped text, no horizontal overflow, and all computed font sizes >= 12px across 8 widths and both OS preferences', async ({
    page,
  }) => {
    test.setTimeout(180000);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      for (const dark of [false, true]) {
        await page.emulateMedia({colorScheme: dark ? 'dark' : 'light'});
        for (const route of ROUTES) {
          await page.goto(route);
          await page.waitForTimeout(120);

          const issues = await page.evaluate(() => {
            const bad = [];
            const vw = window.innerWidth;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
            let node;
            while ((node = walker.nextNode())) {
              const el = node;
              if (
                el.closest('[aria-hidden="true"]') ||
                el.closest('[aria-label="Color families ticker"]') ||
                el.closest('[aria-label^="Filter 3D space by color group"]') ||
                el.closest('[aria-label="Featured UI packs scroller"]')
              ) {
                continue;
              }
              const cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
              if (cs.position === 'absolute' && el.classList.contains('sr-only')) continue;

              const directText = [...el.childNodes]
                .filter((n) => n.nodeType === 3)
                .map((n) => n.textContent.trim())
                .join('');
              if (!directText) continue;

              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) continue;

              const fs = parseFloat(cs.fontSize);
              if (fs < 11.9) {
                bad.push(`SMALL_FONT(${fs}px): ${el.tagName}.${el.className.toString().slice(0, 40)} "${directText.slice(0, 20)}"`);
              }
              if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2) {
                bad.push(`CLIPPED_X(${el.scrollWidth}>${el.clientWidth}): ${el.tagName} "${directText.slice(0, 20)}"`);
              }
              if (rect.right > vw + 2 || rect.left < -2) {
                bad.push(`OFF_VIEWPORT(${Math.round(rect.left)}..${Math.round(rect.right)}/${vw}): ${el.tagName} "${directText.slice(0, 20)}"`);
              }
            }
            return bad;
          });

          expect(issues, `Clipped/small text at ${width}px dark=${dark} on ${route}`).toEqual([]);
        }
      }
    }
  });

  test('removed theme controls are absent from Search and the old demo route', async ({page})=>{
    await page.goto('/tools');
    await page.getByTestId('cmd-k-trigger').click();
    await page.getByRole('combobox').first().fill('switch to dark');
    await expect(page.getByRole('option',{name:/switch to dark/i})).toHaveCount(0);
    await page.goto('/dev/toggles');
    await expect(page.locator('main h1')).toHaveText('Page not found');
  });
});
