import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Mobile Viewport Responsive Layout & Navigation', () => {
  test('renders mobile login, drawer navigation, Companion mobile history, and Goals cleanly without horizontal overflow', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    const loginOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(loginOverflow).toBeLessThanOrEqual(2);

    await loginAsPrimaryUser(page);
    await expect(page).toHaveURL(/\/dashboard$/);

    // Desktop sidebar is hidden on mobile; hamburger menu opens mobile drawer
    const openMenuBtn = page.getByRole('button', { name: 'Open navigation menu' });
    await expect(openMenuBtn).toBeVisible();
    await openMenuBtn.click();

    const mobileDrawer = page.getByRole('dialog', { name: 'Mobile navigation' });
    await expect(mobileDrawer).toBeVisible();
    await captureScreenshot(page, testInfo, 'mobile-nav-drawer');

    // Navigate to My Goals from mobile drawer
    await mobileDrawer.getByRole('button', { name: 'My Goals' }).click();
    await expect(page).toHaveURL(/\/goals$/);
    await expect(mobileDrawer).toBeHidden();

    const goalsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(goalsOverflow).toBeLessThanOrEqual(2);

    // Navigate to AI Companion and toggle mobile Chat History drawer
    await openMenuBtn.click();
    await mobileDrawer.getByRole('button', { name: 'AI Companion' }).click();
    await expect(page).toHaveURL(/\/companion$/);

    const historyToggle = page.getByRole('button', { name: /History \(/i });
    await expect(historyToggle).toBeVisible();
    await historyToggle.click();
    await expect(
      page.getByRole('button', { name: 'Close chat history' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close chat history' }).click();

    await captureScreenshot(page, testInfo, 'mobile-companion-view');
    expect(errors).toEqual([]);
  });
});
