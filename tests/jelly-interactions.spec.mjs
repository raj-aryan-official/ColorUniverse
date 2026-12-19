import { test, expect } from '@playwright/test';

test.use({viewport:{width:375,height:780},colorScheme:'light'});

test('theme survives reload, switches both directions and respects reduced motion', async ({page}) => {
  await page.goto('/colors');
  const toggle = page.getByRole('switch',{name:'Dark mode'});
  const root = page.locator('html');
  await expect(page.locator('.cu-family-grid a')).toHaveCount(634);
  for (const theme of ['dark','light']) {
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme',theme);
    await expect(root).not.toHaveClass(/cu-switching/);
    const colors = await page.locator('meta[name="theme-color"]').evaluateAll(list=>list.map(m=>m.content));
    expect(new Set(colors).size).toBe(1);
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-checked',String(theme==='dark'));
    await expect(root).toHaveAttribute('data-theme',theme);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme','dark');
  await expect(root).not.toHaveClass(/cu-switching/);
});

test('grouping, filters, sorting, comparison and family detail', async ({page})=>{
  await page.goto('/colors');
  const cards = page.locator('.cu-family-grid a');
  await expect(cards).toHaveCount(634);
  const groups = await cards.evaluateAll(links=>links.map(a=>a.querySelector('p').textContent));
  expect(groups.filter((g,i)=>g!==groups[i-1])).toEqual(['Reds','Oranges','Yellows','Greens','Teals','Blues','Violets','Pinks','Browns','Neutrals']);
  await page.getByRole('button',{name:/^Blues/}).click();
  await expect(cards).toHaveCount(84);
  await page.getByLabel('Sort families').selectOption('name');
  await expect(page).toHaveURL(/sort=name/);
  const compare = page.locator('.cu-family-grid button').first();
  await compare.click();
  await expect(compare).toHaveAttribute('aria-pressed','true');
  await compare.click();
  await expect(compare).toHaveAttribute('aria-pressed','false');
  await cards.first().click();
  await expect(page).toHaveURL(/colors\/.+/);
});

test('mobile navigation, resize, footer links and return to top', async ({page})=>{
  await page.goto('/packs');
  const trigger = page.locator('.cu-mobile-trigger');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.locator('#mobile-navigation').getByText('Tools').click();
  await expect(page).toHaveURL(/tools/);
  await trigger.click();
  await page.setViewportSize({width:768,height:810});
  await expect(page.locator('#mobile-navigation')).toHaveCount(0);
  await page.locator('footer').getByText('Saved',{exact:true}).click();
  await expect(page).toHaveURL(/saved/);
  await page.getByRole('button',{name:/Back to top/}).click();
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  await expect(page.getByLabel('Color Universe home')).toBeFocused();
});

test('search replaces the menu and all eight tool tabs open on mobile', async ({page})=>{
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('/tools');
  await page.locator('.cu-mobile-trigger').click();
  await page.getByTestId('cmd-k-trigger').click();
  await expect(page.locator('#mobile-navigation')).toHaveCount(0);
  const dialog = page.getByRole('dialog',{name:'Search'});
  await dialog.getByRole('combobox').fill('sapphir');
  await expect(dialog.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  const tabs = page.getByRole('navigation',{name:'Tool tabs'}).getByRole('link');
  await expect(tabs).toHaveCount(8);
  for (const tab of await tabs.all()) {
    await tab.click();
    await expect(tab).toHaveAttribute('aria-current','page');
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  }
  expect(errors).toEqual([]);
});
