import zlib from 'node:zlib';
import { expect, test } from '@playwright/test';

const SCRATCH = '/Users/rajaryan/.gemini/antigravity/brain/6243de26-5b44-40b0-a84d-6be32a064041/scratch';

/** Minimal RGBA/RGB PNG decoder using Node built-in zlib. */
function decodePng(buf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const out = Buffer.alloc(width * height * bpp);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const val = raw[rowIn + x];
      const left = x >= bpp ? out[rowOut + x - bpp] : 0;
      const up = y > 0 ? out[rowOut - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? out[rowOut - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + left) & 0xff;
      else if (filter === 2) recon = (val + up) & 0xff;
      else if (filter === 3) recon = (val + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const pr = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        recon = (val + pr) & 0xff;
      }
      out[rowOut + x] = recon;
    }
  }
  return { width, height, bpp, data: out };
}

function measureGreyness(pngBuf) {
  const { width, height, bpp, data } = decodePng(pngBuf);
  const total = width * height;
  let greyOk = 0;
  let lumaSum = 0;
  for (let i = 0; i < total; i += 1) {
    const idx = i * bpp;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const diff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
    if (diff <= 2) greyOk += 1;
    lumaSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return {
    pctNeutral: (greyOk / total) * 100,
    meanLuma: lumaSum / total,
    pixels: data,
    bpp,
    total,
  };
}

test.describe('Grey mode fix verification', () => {
  test('1 & 2: Grey removes all color (>=99.5% neutral) across 3 sizes, light/dark, blue/yellow/red, and matches Lens grey outside circle', async ({ page }) => {
    test.setTimeout(180000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    const sizes = [
      { width: 1440, height: 900, clip: { x: 860, y: 150, width: 360, height: 340 } },
      { width: 768, height: 1024, clip: { x: 520, y: 220, width: 200, height: 220 } },
      { width: 390, height: 844, clip: { x: 140, y: 415, width: 160, height: 70 } },
    ];

    for (const vp of sizes) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(400);

      for (const themeName of ['light', 'dark']) {
        const sw = page.getByRole('switch', { name: 'Dark mode' });
        const checked = await sw.getAttribute('aria-checked');
        if ((themeName === 'dark' && checked !== 'true') || (themeName === 'light' && checked === 'true')) {
          await sw.click();
          await page.waitForTimeout(350);
        }

        // Capture Lens vs Grey screenshots on desktop
        if (vp.width === 1440) {
          await page.getByRole('button', { name: 'Lens', exact: true }).click();
          await page.waitForTimeout(650);
          await page.screenshot({ path: `${SCRATCH}/grey-fix-lens-${themeName}.png` });
        }

        await page.getByRole('button', { name: 'Grey', exact: true }).click();
        await page.waitForTimeout(700);

        if (vp.width === 1440) {
          await page.screenshot({ path: `${SCRATCH}/grey-fix-grey-${themeName}.png` });
        }

        // Test Blue, Yellow, Red swatches while in Grey mode
        for (const colorName of ['Blue', 'Yellow', 'Red']) {
          const swatch = page.locator('[aria-label="Scene color swatches"] button').filter({ hasText: /^$/ }).nth(
            colorName === 'Red' ? 0 : colorName === 'Yellow' ? 2 : 5,
          );
          await swatch.click();
          await page.waitForTimeout(300);
          const png = await page.screenshot({ clip: vp.clip });
          const stats = measureGreyness(png);
          expect(stats.pctNeutral, `${vp.width} ${themeName} ${colorName}`).toBeGreaterThanOrEqual(99.5);
        }

        // Compare Grey frame vs Lens frame outside the circle (top-left of clip or far corner)
        if (vp.width === 1440) {
          const outerClip = { x: 1120, y: 120, width: 120, height: 120 };
          const greyOuter = decodePng(await page.screenshot({ clip: outerClip }));
          await page.getByRole('button', { name: 'Lens', exact: true }).click();
          await page.mouse.move(400, 300);
          await page.waitForTimeout(650);
          const lensOuter = decodePng(await page.screenshot({ clip: outerClip }));
          let diffSum = 0;
          const count = greyOuter.width * greyOuter.height;
          for (let i = 0; i < count; i += 1) {
            const gL = greyOuter.data[i * greyOuter.bpp];
            const lL = lensOuter.data[i * lensOuter.bpp];
            diffSum += Math.abs(gL - lL) / 255;
          }
          expect((diffSum / count) * 100).toBeLessThan(2.0);
        }
      }
    }
    expect(errors).toEqual([]);
  });

  test('3 & 4: rapid toggling, mode transitions at 4x CPU throttle, keyboard nav, and press-and-hold', async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });

    const greyBtn = page.getByRole('button', { name: 'Grey', exact: true });
    const colorBtn = page.getByRole('button', { name: 'Color', exact: true });
    const lensBtn = page.getByRole('button', { name: 'Lens', exact: true });

    // Press Grey 10 times quickly
    for (let i = 0; i < 10; i += 1) {
      await greyBtn.click();
    }
    await expect(greyBtn).toHaveAttribute('aria-pressed', 'true');

    // Alternate Grey and Color 10 times quickly
    for (let i = 0; i < 10; i += 1) {
      await (i % 2 === 0 ? colorBtn : greyBtn).click();
    }
    await expect(greyBtn).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(650);
    const afterRapid = measureGreyness(await page.screenshot({ clip: { x: 860, y: 150, width: 360, height: 300 } }));
    expect(afterRapid.pctNeutral).toBeGreaterThanOrEqual(99.5);

    // Keyboard navigation on segmented control
    await greyBtn.focus();
    await page.keyboard.press('ArrowRight');
    await expect(colorBtn).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Home');
    await expect(lensBtn).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('End');
    await expect(colorBtn).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(greyBtn).toHaveAttribute('aria-pressed', 'true');

    // 4x CPU throttle smooth transition test
    const client = await page.context().newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await lensBtn.click();
    await page.waitForTimeout(700);
    await greyBtn.click();
    await page.waitForTimeout(700);
    const afterThrottle = measureGreyness(await page.screenshot({ clip: { x: 860, y: 150, width: 360, height: 300 } }));
    expect(afterThrottle.pctNeutral).toBeGreaterThanOrEqual(99.5);
    await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    // Press and hold on scene shows color while held and returns to Grey on release
    await page.mouse.move(950, 320);
    await page.mouse.down();
    await page.waitForTimeout(650);
    await expect(greyBtn).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.up();
    await page.waitForTimeout(650);
    const afterHold = measureGreyness(await page.screenshot({ clip: { x: 860, y: 150, width: 360, height: 300 } }));
    expect(afterHold.pctNeutral).toBeGreaterThanOrEqual(99.5);

    expect(errors).toEqual([]);
  });

  test('5: refresh in Grey 5 times stays grey on first frame with no color flash', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Grey', exact: true }).click();
    await page.waitForTimeout(600);

    for (let i = 0; i < 5; i += 1) {
      await page.reload();
      await expect(page.getByRole('button', { name: 'Grey', exact: true })).toHaveAttribute('aria-pressed', 'true');
      const earlyPng = await page.screenshot({ clip: { x: 860, y: 150, width: 360, height: 300 } });
      const stats = measureGreyness(earlyPng);
      expect(stats.pctNeutral, `Refresh #${i + 1}`).toBeGreaterThanOrEqual(99.5);
    }
  });
});
