import {expect, test} from '@playwright/test';

async function comparison(page) {
  await page.goto('/?p=E63946');
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
  await page.locator('.j-stop').first().evaluate(el=>el.scrollIntoView({block:'center'}));
  const slider=page.getByRole('slider',{name:'Greyscale to color comparison'});
  await slider.scrollIntoViewIfNeeded();
  return slider;
}

test('only the comparison sample is greyscale at phone, tablet and desktop widths', async ({page})=>{
  for(const width of [390,768,1440]){
    await page.setViewportSize({width,height:900});
    const slider=await comparison(page);
    const layers=slider.locator('..').locator(':scope > div');
    await expect(layers.nth(0)).toHaveCSS('filter','grayscale(1)');
    await expect(layers.nth(1)).toHaveCSS('filter','none');
    await expect(page.locator('.j-hero')).toHaveCSS('filter','none');
  }
});

test('arrow keys and Shift update the divider within its advertised limits', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const slider=await comparison(page);
  for (let i=0;i<10;i++) await slider.press('Shift+ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow','98');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuenow','96');
  for (let i=0;i<10;i++) await slider.press('Shift+ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuenow','2');
});

test('dragging changes the split without changing the chosen primary',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const slider=await comparison(page);
  const box=await slider.boundingBox();
  const wrap=await slider.locator('..').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(wrap.x+wrap.width*.25,box.y+box.height/2,{steps:6});
  await page.mouse.up();
  await expect(slider).toHaveAttribute('aria-valuenow','25');
  await expect(page).toHaveURL(/p=E63946/);
});
