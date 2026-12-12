import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

async function assertLogosUnstretched(page) {
  const results = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img[src*="/brand/"]'));
    return imgs
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .map((img) => {
        const rect = img.getBoundingClientRect();
        const natRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const renRatio = rect.width / Math.max(1, rect.height);
        return {
          src: img.getAttribute('src'),
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          width: rect.width,
          height: rect.height,
          ratioDiff: Math.abs(natRatio - renRatio),
        };
      });
  });

  expect(results.length).toBeGreaterThan(0);
  for (const item of results) {
    expect(item.complete).toBe(true);
    expect(item.naturalWidth).toBeGreaterThan(0);
    expect(item.ratioDiff).toBeLessThan(0.05);
  }
}

test.describe('Phase 3 Brand Logo & Favicon Verification', () => {
  test('renders official PGA full/icon logos and favicon across light/dark, auth, desktop sidebar, and mobile without distortion', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);

    // 1. Favicon metadata & asset response
    await page.goto('/login');
    const iconHref = await page
      .locator('link[rel="icon"]')
      .getAttribute('href');
    expect(iconHref).toBe('/favicon.png');

    const favRes = await page.request.get('/favicon.png');
    expect(favRes.status()).toBe(200);
    const fullRes = await page.request.get('/brand/pga-logo-full.png');
    expect(fullRes.status()).toBe(200);
    const iconRes = await page.request.get('/brand/pga-logo-icon.png');
    expect(iconRes.status()).toBe(200);

    // 2. Login full logo (light + dark theme)
    await expect(page.locator('img[src="/brand/pga-logo-full.png"]')).toBeVisible();
    await assertLogosUnstretched(page);
    await captureScreenshot(page, testInfo, 'login-brand-light');

    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await page.waitForTimeout(350);
    await assertLogosUnstretched(page);
    await captureScreenshot(page, testInfo, 'login-brand-dark');
    await page.getByRole('button', { name: 'Toggle theme' }).click();

    // 3. Signup full logo
    await page.getByRole('button', { name: 'Create an account' }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.locator('img[src="/brand/pga-logo-full.png"]')).toBeVisible();
    await assertLogosUnstretched(page);

    // 4. Desktop authenticated sidebar (collapsed & expanded) + light/dark
    await loginAsPrimaryUser(page);
    await assertLogosUnstretched(page);

    const aside = page.getByRole('complementary', { name: 'Primary Navigation' });
    await aside.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(aside.getByText('PGuidesA')).toBeVisible();
    await assertLogosUnstretched(page);
    await captureScreenshot(page, testInfo, 'sidebar-expanded-brand-light');

    // Toggle dark theme in authenticated layout
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await assertLogosUnstretched(page);
    await captureScreenshot(page, testInfo, 'sidebar-expanded-brand-dark');
    await page.getByRole('button', { name: /Switch to light theme/i }).click();

    // 5. Mobile viewport compact navbar icon & mobile drawer logo
    await page.setViewportSize({ width: 390, height: 844 });
    await assertLogosUnstretched(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Mobile navigation' });
    await expect(drawer.locator('img[src="/brand/pga-logo-icon.png"]')).toBeVisible();
    await assertLogosUnstretched(page);
    await captureScreenshot(page, testInfo, 'mobile-brand-drawer');

    expect(errors).toEqual([]);
  });
});
