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
  for (const width of [390, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await bar.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(bar).toBeInViewport({ ratio: 1 });
    await bar.evaluate(async el => {
      // The section has a one-time entrance animation before pointer interaction.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.all(el.getAnimations().map(animation => animation.finished));
    });
    const box = await bar.boundingBox();
    // Target stripe centers. A fractional pixel on a boundary can round to either neighbor.
    for (const stripe of [1, 4, 38, 19, 20, 29]) {
      const x = box.x + box.width * (stripe - 0.5) / 38;
      await page.mouse.move(Math.round(x), Math.round(box.y + box.height / 2));
      await expect(bar).toHaveAttribute('aria-valuenow', String(stripe));
    }
    const after = await bar.boundingBox();
    for (const axis of ['x', 'y', 'width', 'height']) {
      expect(Math.abs(after[axis] - box[axis]), axis).toBeLessThan(1);
    }
  }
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
