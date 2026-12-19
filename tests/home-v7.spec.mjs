import { expect, test } from '@playwright/test';

const WIDTHS = [360, 390, 768, 1440];

test.describe('Home v7 Scrolltide Suite', () => {
  test('No overflow, no cut headings, no text < 12px, and no blue outline at 360/390/768/1440 with both system preferences', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const dark of [false, true]) {
        await page.goto('/');
        await page.emulateMedia({colorScheme:dark?'dark':'light'});
        await page.waitForTimeout(200);

        const report = await page.evaluate((vw) => {
          const issues = [];
          if (document.documentElement.scrollWidth > vw + 1) {
            issues.push(`HORIZONTAL_OVERFLOW(${document.documentElement.scrollWidth} > ${vw})`);
          }
          const active = document.activeElement;
          if (active && active !== document.body && getComputedStyle(active).outlineStyle !== 'none') {
            issues.push(`UNEXPECTED_FOCUS_OUTLINE(${active.tagName})`);
          }
          for (const h of document.querySelectorAll('h1, h2, h3')) {
            const st = getComputedStyle(h);
            if (st.display === 'none' || h.offsetParent === null) continue;
            if (h.scrollHeight > h.clientHeight + 2) {
              issues.push(`CUT_HEADING(${h.tagName}: ${h.scrollHeight} > ${h.clientHeight})`);
            }
          }
          for (const el of document.querySelectorAll('main p, main a, main button, main span, header a, header button')) {
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || el.offsetParent === null) continue;
            if (el.closest('[aria-hidden="true"]')) continue;
            const fs = parseFloat(st.fontSize);
            if (fs < 11.9 && el.textContent?.trim()) {
              issues.push(`SMALL_TEXT(${fs}px): ${el.textContent.trim().slice(0, 24)}`);
            }
          }
          return issues;
        }, width);

        expect(report, `Issues at ${width}px dark=${dark}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });

  test('filter featured packs and launch Studio from the closing band',async({page})=>{
    await page.goto('/?p=112233');
    await page.locator('.j-stop').nth(2).evaluate(el=>el.scrollIntoView({block:'center'}));
    const blues=page.getByLabel('Filter packs by group').getByText('Blues');
    await blues.click();
    await expect(blues).toHaveAttribute('aria-pressed','true');
    await page.getByLabel('Sort packs').selectOption('hue');
    await expect(page.getByLabel('UI packs').locator('a[href^="/packs/"]').first()).toBeVisible();
    await page.locator('.j-stop').nth(5).evaluate(el=>el.scrollIntoView({block:'center'}));
    const input=page.getByLabel('Hex color code');
    await input.fill('#0F52BA');
    await input.press('Enter');
    await expect(page).toHaveURL(/studio.*p=0F52BA/);
  });
});
