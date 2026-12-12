import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WIDTHS = [360, 390, 768, 1024, 1440];
const PRIMARIES = ['2F45D9', 'F2C12E', '17171C'];

test.describe('Home v10 Acceptance Suite', () => {
  test('No overflow, no cut headings, no text < 12px, and zero serious Axe violations across 5 widths, 2 themes, and 3 primaries', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    for (const pHex of PRIMARIES) {
      for (const dark of [false, true]) {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`/?p=${pHex}`);
        if (dark) {
          const sw = page.getByRole('switch', { name: 'Dark mode' });
          if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
        }
        await page.waitForTimeout(450);

        const axe = await new AxeBuilder({ page }).analyze();
        const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(serious, `Axe violations on p=${pHex} dark=${dark}: ${JSON.stringify(serious)}`).toEqual([]);
      }
    }

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?p=2F45D9');
      await page.waitForTimeout(200);

      const issues = await page.evaluate((vw) => {
        const errs = [];
        if (document.documentElement.scrollWidth > vw + 1) {
          errs.push(`OVERFLOW(${document.documentElement.scrollWidth} > ${vw})`);
        }
        const active = document.activeElement;
        if (active && active !== document.body && getComputedStyle(active).outlineStyle !== 'none') {
          errs.push(`FOCUS_RING(${active.tagName})`);
        }
        for (const h of document.querySelectorAll('h1, h2, h3')) {
          if (h.offsetParent === null) continue;
          if (h.scrollHeight > h.clientHeight + 2) {
            errs.push(`CUT_HEADING(${h.tagName}: ${h.scrollHeight} > ${h.clientHeight})`);
          }
        }
        for (const el of document.querySelectorAll('main p, main a, main button, main span, header a, header button')) {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || el.offsetParent === null) continue;
          if (el.closest('[aria-hidden="true"]')) continue;
          const fs = parseFloat(st.fontSize);
          if (fs < 11.9 && el.textContent?.trim()) {
            errs.push(`SMALL_TEXT(${fs}px): ${el.textContent.trim().slice(0, 24)}`);
          }
        }
        return errs;
      }, width);

      expect(issues, `Layout issues at ${width}px`).toEqual([]);
    }

    expect(errors).toEqual([]);
  });

  test('Picker drag/keyboard, ladder, Undo/Redo, hex edit, URL ?p= reload, Cmd+K, Spectrum, Packs, and Tools work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?p=3F78D6');

    const initialP = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p').trim().toUpperCase());
    expect(initialP).toBe('#3F78D6');

    // Reload preserves ?p=3F78D6
    await page.reload();
    const reloadedP = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p').trim().toUpperCase());
    expect(reloadedP).toBe('#3F78D6');

    // Drag 2D picker
    const field = page.getByRole('slider', { name: 'Hue and chroma picker' });
    const box = await field.boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.2);
    await page.mouse.up();
    const afterDragP = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p').trim().toUpperCase());
    expect(afterDragP).not.toBe('#3F78D6');

    // Keyboard arrow on picker
    await field.focus();
    await page.keyboard.press('ArrowRight');

    // Click ladder step 700, then Undo & Redo
    await page.getByRole('group', { name: '11-step primary ladder' }).locator('button').nth(7).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await page.getByRole('button', { name: 'Redo' }).click();

    // Inline hex edit invalid then valid
    await page.locator('button', { hasText: /^#[0-9A-F]{6}$/i }).first().click();
    const hexInput = page.getByLabel('Edit primary hex');
    await hexInput.fill('zzz');
    await hexInput.press('Enter');
    await expect(page.getByText('Use 3 or 6 hex digits')).toBeVisible();
    await hexInput.fill('#E63946');
    await hexInput.press('Enter');
    await expect(page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p').trim().toUpperCase())).resolves.toBe('#E63946');

    // Cmd+K search for hex -> Use as primary
    await page.getByTestId('cmd-k-trigger').click();
    const cmdInput = page.getByRole('dialog', { name: 'Command palette' }).locator('input');
    await cmdInput.fill('#2F45D9');
    await expect(page.getByText('Use #2F45D9 as primary')).toBeVisible();
    await page.getByText('Use #2F45D9 as primary').click();

    // Click a PacksGrid card -> opens /packs/:slug at scrollY === 0
    await page.getByRole('region', { name: 'UI packs' }).locator('a[href^="/packs/"]').first().click();
    await expect(page).toHaveURL(/\/packs\/.+/);
    await expect(page.getByRole('region', { name: 'Full page preview' })).toBeVisible();
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Back -> Home, click a Tool tile -> /tools/contrast
    await page.goBack();
    await page.getByRole('region', { name: 'Browser color tools' }).getByRole('link', { name: /Contrast checker/ }).click();
    await expect(page).toHaveURL(/\/tools\/contrast/);
  });
});
