import path from 'node:path';
import { expect } from '@playwright/test';

export function getPrimaryTestCredentials() {
  const email = process.env.PGA_E2E_EMAIL;
  const password = process.env.PGA_E2E_PASSWORD;
  if (!email || !password) {
    throw new Error('Missing isolated E2E test credentials from globalSetup.');
  }
  return { email, password };
}

/**
 * Signs into PGA via the Login page UI using isolated E2E credentials.
 */
export async function loginWithCredentials(page, email, password) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: /Sign In/i }).click();

  await expect(page.getByRole('button', { name: 'User profile menu' })).toBeVisible({
    timeout: 20_000,
  });
}

export async function loginAsPrimaryUser(page) {
  const { email, password } = getPrimaryTestCredentials();
  await loginWithCredentials(page, email, password);
}

/**
 * Attaches an untracked screenshot to both disk (test-results/screenshots)
 * and the Playwright HTML report for visual audit.
 */
export async function captureScreenshot(page, testInfo, slug) {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase();
  const project = testInfo.project.name || 'default';
  const filePath = path.resolve(
    'test-results',
    'screenshots',
    `${project}-${safeSlug}.png`
  );
  const buffer = await page.screenshot({ path: filePath, fullPage: true });
  await testInfo.attach(slug, {
    body: buffer,
    contentType: 'image/png',
  });
}

/**
 * Installs a listener that tracks uncaught page errors during a test.
 */
export function trackPageErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => {
    errors.push(err?.message || String(err));
  });
  return errors;
}
