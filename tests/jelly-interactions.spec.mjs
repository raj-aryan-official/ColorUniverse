import { test, expect } from '@playwright/test';

test.use({viewport:{width:375,height:780},colorScheme:'light'});

test('packs append automatically, reset on search and stop at the last pack', async ({page})=>{
  test.setTimeout(60000);
  await page.goto('/packs');
  const packs = page.locator('.cu-pack-grid article');
  await expect(packs).toHaveCount(24);
  await expect(page.getByRole('button',{name:/Load more/i})).toHaveCount(0);
  const scroll = () => page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await scroll();
  await expect(packs).toHaveCount(48);
  const search = page.getByLabel('Search UI packs');
  await search.fill('zzzzzzz');
  await expect(packs).toHaveCount(0);
  await search.clear();
  await expect(packs).toHaveCount(24);
  for(let count=24;count<477;count+=24){
    await scroll();
    await expect(packs).toHaveCount(Math.min(477,count+24));
  }
  const paths = await packs.locator('a[href^="/packs/"]').evaluateAll(links=>links.map(a=>a.pathname));
  expect(new Set(paths).size).toBe(477);
  await scroll();
  await expect(page.locator('footer')).toBeInViewport();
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
