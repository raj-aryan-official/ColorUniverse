import { expect, test } from '@playwright/test';

test.describe('Part 2 Core Tools (Cmd+K, Generate, Contrast, Convert, Compare)', () => {
  test('Command palette opens with Ctrl/Cmd+K, searches families, and navigates', async ({
    page,
  }) => {
    await page.goto('/tools');
    await page.getByTestId('cmd-k-trigger').click();
    const dialog = page.getByRole('dialog', {name:'Search'});
    await dialog.getByRole('combobox').fill('sapphir');
    await dialog.getByRole('option',{name:/Sapphire/i}).first().click();
    await expect(page).toHaveURL(/colors\/sapphire/);
  });

  test('Generator builds harmony palettes in URL, supports Undo and Compare tray', async ({
    page,
  }) => {
    await page.goto('/generate');
    await expect(page.getByRole('heading', { name: 'Palette generator' })).toBeVisible();
    await page.getByRole('button', { name: 'Generate (Space)' }).click();
    await expect(page).toHaveURL(/\/generate\?c=[0-9A-F-]+/i);

    const urlAfterGen = page.url();
    await page.getByRole('button', { name: 'Undo' }).click();
    expect(page.url()).not.toBe(urlAfterGen);

    await page.getByRole('button', { name: 'Compare' }).first().click();
    await expect(page.getByRole('complementary', { name: 'Compare colors tray' })).toBeVisible();
  });

  test('Contrast checker computes WCAG + APCA and Fix it makes failing pair pass', async ({
    page,
  }) => {
    await page.goto('/contrast?fg=EF4444&bg=F8FAFC');
    await expect(page.getByRole('heading', { name: 'Contrast checker' })).toBeVisible();
    const fixBtn = page.getByRole('button', { name: 'Fix it' });
    await expect(fixBtn).toBeVisible();
    await fixBtn.click();
    await expect(fixBtn).toHaveCount(0);
    await expect(page.getByText('Normal text AA (4.5:1)')).toBeVisible();
  });

  test('Converter parses CSS color names and shows nearest families + scales', async ({ page }) => {
    await page.goto('/convert');
    await expect(page.getByRole('heading', { name: 'Color converter' })).toBeVisible();
    const input = page.getByLabel('Color input');
    await input.fill('rebeccapurple');
    await expect(page).toHaveURL(/c=663399/);
    await expect(page.getByRole('heading', { name: 'Nearest families' })).toBeVisible();
  });

  test('Space 3D explorer switches OKLCH/RGB/HSL layouts and Studio switches 3D materials', async ({
    page,
  }) => {
    await page.goto('/space');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('3D Space explorer');
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect(page.getByLabel('Top view mini-map')).toBeVisible();

    await page.getByRole('button', { name: 'RGB cube' }).click();
    await expect(page.getByRole('button', { name: 'RGB cube' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'HSL double cone' }).click();
    await expect(page.getByRole('button', { name: 'HSL double cone' })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Next color' }).click();
    await expect(page.getByText('2 / 634')).toBeVisible();

    await page.goto('/studio?p=2F45D9');
    await expect(page.locator('aside canvas')).toHaveCount(2);
    await page.getByRole('button', { name: 'glass' }).click();
    await expect(page.getByRole('button', { name: 'glass' })).toHaveAttribute('aria-pressed', 'true');
    const picker = page.getByRole('slider', { name: '3D OKLCH cylinder picker' });
    await picker.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByLabel('Primary HEX input')).not.toHaveValue('#2F45D9');

    await page.getByRole('button', { name: 'room' }).click();
    await expect(page.getByRole('button', { name: 'evening' })).toBeVisible();
  });

  test('Image to palette, Gradient maker, Learn pages, and Shortcut sheet work', async ({
    page,
  }) => {
    await page.goto('/generate/image');
    await expect(page.getByRole('heading', { name: 'Image to palette' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Swatch 1/ })).toBeVisible();

    await page.goto('/gradient');
    await expect(page).toHaveURL(/\/tools\/gradient/);
    await expect(page.getByRole('heading', { name: 'Gradient maker' })).toBeVisible();
    await page.getByRole('button', { name: 'radial' }).click();
    await expect(page.locator('pre')).toContainText('radial-gradient');

    await page.goto('/learn');
    await expect(page).toHaveURL(/\/tools\/generate/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tools');
    await page.locator('summary', { hasText: 'Why?' }).click();
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toHaveCount(0);
  });

  test('home tool tiles link to all browser tools', async ({page})=>{
    await page.goto('/');
    await page.locator('.j-stop').nth(4).evaluate(el=>el.scrollIntoView({block:'center'}));
    const tiles=page.getByLabel('Browser color tools');
    for(const id of ['contrast','image','gradient','cvd','generate','shades','convert','compare']){
      await expect(tiles.locator('a[href="/tools/'+id+'"]')).toHaveCount(1);
    }
  });

  test('Pack filtering, Studio screens and legacy Doctor redirect', async ({
    page,
  }) => {
    await page.goto('/packs');
    await expect(page.getByText('Pack of the week')).toBeVisible();
    await page.getByLabel('Filter by use case').selectOption('Dashboard');
    await expect(page).toHaveURL(/useCase=Dashboard/);

    await page.goto('/studio?p=2F45D9');
    const screens=page.getByLabel('Preview screen');
    await screens.selectOption('pricing');
    await expect(screens).toHaveValue('pricing');
    await expect(page.getByRole('heading',{name:'Usage guide'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Similar packs'})).toBeVisible();
    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/tools\/contrast/);
    await expect(page.getByRole('heading',{name:'Contrast checker'})).toBeVisible();
  });
});
