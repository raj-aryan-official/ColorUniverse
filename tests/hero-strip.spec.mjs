import {expect,test} from '@playwright/test';

test('the eight jelly swatches fit and stay distinct at each breakpoint',async({page})=>{
  await page.goto('/?p=0F52BA');
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
  await page.locator('.j-baby').evaluateAll(buttons=>Promise.all(buttons.flatMap(b=>b.getAnimations().map(a=>a.finished))));
  const rail=page.getByRole('group',{name:'Scene color swatches'});
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844});
    await expect(rail.getByRole('button')).toHaveCount(8);
    const boxes=await rail.getByRole('button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect()));
    for(const [i,box] of boxes.entries()){
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.width).toBeGreaterThan(24);
      if(i) expect(box.left).toBeGreaterThanOrEqual(boxes[i-1].right-1);
    }
  }
});

test('arrow keys page through the catalogue and Enter picks a jelly',async({page})=>{
  await page.goto('/?p=0F52BA');
  await expect(page.locator('.cu-nav-skin path')).toHaveAttribute('d',/^M/);
  const first=page.locator('.j-baby').first();
  const name=await first.getAttribute('aria-label');
  await first.press('ArrowRight');
  await expect(first).not.toHaveAttribute('aria-label',name);
  await first.press('ArrowLeft');
  await expect(first).toHaveAttribute('aria-label',name);
  await first.press('Enter');
  await expect(first).toHaveAttribute('aria-pressed','true');
});
