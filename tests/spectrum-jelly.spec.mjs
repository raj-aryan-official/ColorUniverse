import { test, expect } from '@playwright/test';

test('spectrum covers the catalog, keeps stable bounds and supports keyboard and color selection', async ({page}) => {
  await page.goto('/?p=E8A7E2');
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d', /^M/);
  await page.locator('.j-stop').nth(3).evaluate(el=>el.scrollIntoView({block:'center'}));
  const bar = page.getByRole('slider',{name:'Color spectrum stripes'});
  await bar.scrollIntoViewIfNeeded();
  await expect(bar).toHaveAttribute('aria-valuemax','634');
  await bar.focus();
  await bar.press('End');
  await expect(bar).toHaveAttribute('aria-valuenow','634');
  await bar.press('ArrowLeft');
  await expect(bar).toHaveAttribute('aria-valuenow','633');
  const filters=page.getByRole('group',{name:'Spectrum groups'});
  await filters.getByRole('button',{name:/Neutrals/}).click();
  await expect(bar).toHaveAttribute('aria-valuemax','38');
  await page.evaluate(()=>document.fonts.ready);
  await bar.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect.poll(()=>bar.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.left+r.width*.1,r.top+r.height/2));
  })).toBe(true);
  const box=await bar.boundingBox();
  for (const pos of [.1,.99,.5,.75]) {
    await page.mouse.move(box.x+box.width*pos,box.y+box.height*.5);
    await expect(bar).toHaveAttribute('aria-valuenow',String(Math.floor(pos*38)+1));
  }
  expect(await bar.boundingBox()).toEqual(box);
  const hex=(await bar.getAttribute('aria-valuetext')).split('#').pop();
  await page.getByRole('region',{name:'Spectrum colors'}).getByRole('button',{name:'Use as primary'}).click();
  await expect(page).toHaveURL(new RegExp('p='+hex,'i'));
  await page.getByRole('region',{name:'Spectrum colors'}).getByRole('link',{name:'Open',exact:true}).click();
  await expect(page).toHaveURL(/\/colors\//);
});

test('mobile menu is centered and touch previews a stripe without leaving the homepage', async ({browser})=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto('/?p=2F45D9');
  await page.getByRole('button',{name:'Open menu'}).tap();
  const links=page.locator('#mobile-navigation a');
  await expect(links).toHaveCount(4);
  for(const link of await links.all()) await expect(link).toHaveCSS('justify-content','center');
  await page.getByRole('button',{name:'Close menu'}).tap();
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d', /^M/);
  await page.locator('.j-stop').nth(3).evaluate(el=>el.scrollIntoView({block:'center'}));
  const bar = page.getByRole('slider',{name:'Color spectrum stripes'});
  await bar.scrollIntoViewIfNeeded();
  await bar.tap({position:{x:42,y:70}});
  const before=await bar.getAttribute('aria-valuenow');
  await bar.tap({position:{x:233,y:70}});
  await expect(bar).not.toHaveAttribute('aria-valuenow',before);
  await expect(page).not.toHaveURL(/\/colors\//);
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(390);
  await page.close();
});
