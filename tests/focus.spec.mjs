import { expect, test } from '@playwright/test';

test.describe('Focus, responsive header and keyboard controls', () => {
  test('No focus ring on initial load or h1 after navigation; Tab reveals focus ring on controls', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // (a) Initial load never focuses h1/main and shows no outline
    const initialState = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(initialState.tag).not.toBe('H1');
    expect(initialState.tag).not.toBe('MAIN');
    expect(initialState.outline).toBe('none');

    // (b) Client-side navigation moves focus to h1 with outlineStyle === 'none'
    await page.getByRole('link', { name: 'Browse colors' }).click();
    await expect(page).toHaveURL(/\/colors/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(800);
    const navFocus = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(navFocus.tag).toBe('H1');
    expect(navFocus.outline).toBe('none');

    // (c) Pressing Tab moves focus to an interactive control with visible focus ring
    await page.keyboard.press('Tab');
    const tabFocus = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        outline: el ? getComputedStyle(el).outlineStyle : 'none',
      };
    });
    expect(['A', 'BUTTON', 'INPUT', 'SELECT']).toContain(tabFocus.tag);
    expect(tabFocus.outline).not.toBe('none');
  });

  test('header exposes desktop links or mobile menu without overflow', async ({page})=>{
    await page.goto('/');
    for(const width of [1440,768,699,390,320]){
      await page.setViewportSize({width,height:850});
      const nav=page.getByLabel('Primary navigation');
      const menu=page.getByRole('button',{name:'Open menu'});
      if(width>=700) await expect(nav.getByText('Tools')).toBeVisible();
      else await expect(menu).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });

  test('keyboard focus reaches the jelly canvas and Enter changes color',async ({page})=>{
    await page.goto('/?p=0F52BA');
    const jelly=page.locator('.j-hero canvas');
    await jelly.press('Enter');
    await expect(page.getByRole('link',{name:'Open studio'})).not.toHaveAttribute('href',/0F52BA/);
    await expect(jelly).toBeFocused();
  });
});
