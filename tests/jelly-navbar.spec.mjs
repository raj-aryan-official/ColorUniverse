import { expect, test } from '@playwright/test';

test('Auto rotates the eight jellies every 45 seconds and respects pause', async ({page})=>{
  await page.clock.install();
  await page.goto('/?p=E8A7E2');
  const buttons = page.locator('.j-baby');
  await expect(buttons).toHaveCount(8);
  const names = () => buttons.evaluateAll(items => items.map(item=>item.getAttribute('aria-label')));
  const toggle = page.getByRole('switch',{name:'Auto'});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked','false');
  const initial = await names();
  await page.clock.fastForward(46000);
  expect(await names()).toEqual(initial);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked','true');
  await page.clock.fastForward(44000);
  expect(await names()).toEqual(initial);
  await page.clock.fastForward(1100);
  const second = await names();
  expect(second.every((name,i)=>name!==initial[i])).toBe(true);
  await page.clock.fastForward(45000);
  await expect.poll(names).not.toEqual(second);
  await buttons.first().click();
  await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
  await expect(buttons.first().locator('.j-bean')).toHaveCSS('outline-style','none');
});

test('navbar stretches and restores its active link on another route', async ({page})=>{
  await page.goto('/colors');
  const nav = page.getByRole('navigation',{name:'Primary navigation'});
  await expect(nav).toHaveClass(/j-highlight/);
  const left = () => nav.evaluate(n=>n.style.getPropertyValue('--a'));
  await page.evaluate(()=>document.fonts.ready);
  const initial = await left();
  await nav.getByRole('link',{name:'Studio'}).hover();
  await expect.poll(left).not.toEqual(initial);
  await page.mouse.move(25,370);
  await expect.poll(left).toEqual(initial);
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
  await expect(nav.locator('a').first()).toHaveCSS('font-family',/Bagel Fat One/);
});
