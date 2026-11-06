import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

export async function checkProfileLayout(browser, origin) {
  const context = await browser.newContext();
  try {
    await context.addInitScript(() => {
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
        assert.ok(left.x + left.width + 24 <= right.x, 'Identity overlaps tablet portrait at ' + width);
        assert.ok(right.x + right.width <= width && right.x >= width / 2, 'Portrait outside its right column');
        assert.ok(left.y < right.y + right.height && left.y + left.height > right.y, 'Header columns stack vertically');
      }
      assert.equal(await page.getByText('Add or manage wardrobe items').count(), 0);
      await page.screenshot({ path: 'profile-layout-reports/profile-' + width + '.png' });
      console.log('Verified profile columns and photo selection at ' + width + ' x ' + height);
    }
  } finally {
    await context.close();
  }
}
