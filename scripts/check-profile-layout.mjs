import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

export async function checkProfileLayout(browser, origin) {
  const context = await browser.newContext();
  try {
    await context.addInitScript(() => {
      if (localStorage.getItem('@fitcheck/account')) return;
      const makePhoto = color => {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 300, 400);
        return canvas.toDataURL();
      };
      localStorage.setItem('@fitcheck/account', JSON.stringify({
        version: 1, roles: [], safety: {}, onboardingCompletedAt: '2026-01-01',
        displayName: 'Alexandria Montgomery Rivera', profilePhotoUri: makePhoto('#334455'),
        sideProfilePhotoUri: makePhoto('#796459'),
      }));
    });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await mkdir('profile-layout-reports', { recursive: true });
    for (const [width, height] of [[390, 844], [768, 1024], [1024, 1366], [1366, 1024]]) {
      await page.setViewportSize({ width, height });
      await page.goto(origin + '/profile');
      const identity = page.getByTestId('profile-identity');
      const portrait = page.getByTestId('profile-portrait');
      await identity.getByText('ALEXANDRIA MONTGOMERY RIVERA').waitFor();
      const label = width >= 768 ? 'Your side-profile portrait' : 'Your profile photo';
      await portrait.getByLabel(label).first().waitFor({ state: 'attached' });
      const [left, right] = await Promise.all([identity.boundingBox(), portrait.boundingBox()]);
      assert.ok(left && right);
      if (width >= 768) {
        const gradient = await page.getByTestId('profile-header-gradient').boundingBox();
        assert.ok(gradient && gradient.width >= width - 1, 'Gradient must span the full profile header');
        assert.equal(await portrait.evaluate(el => parseFloat(getComputedStyle(el).borderTopRightRadius)), 0);
        const cover = await portrait.evaluate(el => [el, ...el.querySelectorAll('*')].some(node => {
          const css = getComputedStyle(node);
          return css.backgroundSize === 'cover' || (node.tagName === 'IMG' && css.objectFit === 'cover');
        }));
        assert.ok(cover, 'The side portrait must fill its frame');
        assert.ok(left.x + left.width + 24 <= right.x, 'Identity overlaps tablet portrait at ' + width);
        assert.ok(right.x + right.width <= width && right.x >= width / 2, 'Portrait outside its right column');
        assert.ok(left.y < right.y + right.height && left.y + left.height > right.y, 'Header columns stack vertically');
      }
      assert.equal(await page.getByText('Add or manage wardrobe items').count(), 0);
      await page.screenshot({ path: 'profile-layout-reports/profile-' + width + '.png' });
      console.log('Verified profile columns and photo selection at ' + width + ' x ' + height);
    }
    await page.evaluate(() => {
      const key = '@fitcheck/account';
      const account = JSON.parse(localStorage.getItem(key));
      account.profilePortrait = { uri: account.profilePhotoUri, zoom: 1, x: 0, y: 0 };
      localStorage.setItem(key, JSON.stringify(account));
    });
    await page.goto(origin + '/profile-settings');
    await page.getByRole('button', { name: 'Edit profile portrait' }).click();
    await page.getByRole('button', { name: 'Touch up background' }).click();
    const canvas = page.getByLabel('Erase leftover portrait background');
    const centerAlpha = () => canvas.evaluate(el => el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data[3]);
    await page.waitForFunction(() => document.querySelector('canvas[aria-label="Erase leftover portrait background"]')?.height === 400);
    assert.equal(await centerAlpha(), 255);
    await canvas.click();
    assert.equal(await centerAlpha(), 0);
    await page.getByRole('button', { name: 'Undo stroke' }).click();
    assert.equal(await centerAlpha(), 255);
    await canvas.click();
    await page.getByRole('button', { name: 'Apply touch-up' }).click();
    await page.getByRole('button', { name: 'Save portrait' }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Edit profile portrait' }).click();
    await page.getByRole('button', { name: 'Touch up background' }).click();
    await page.waitForFunction(() => document.querySelector('canvas[aria-label="Erase leftover portrait background"]')?.height === 400);
    assert.equal(await centerAlpha(), 0);
  } finally {
    await context.close();
  }
}
