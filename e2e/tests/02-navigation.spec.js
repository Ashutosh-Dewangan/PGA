import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

const SIDEBAR_ROUTES = [
  { label: 'Dashboard', path: '/dashboard', headingPattern: /Good (Morning|Afternoon|Evening)/i },
  { label: 'Daily Planner', path: '/planner', headingPattern: /^Daily Planner$/ },
  { label: 'AI Companion', path: '/companion', headingPattern: /^AI Companion$/ },
  { label: 'My Space', path: '/space', headingPattern: /^My Space$/ },
  { label: 'My Goals', path: '/goals', headingPattern: /^My Goals$/ },
  { label: 'My Progress', path: '/progress', headingPattern: /^My Progress$/ },
  { label: 'Weekly Insights', path: '/insights', headingPattern: /^Weekly Insights$/ },
  { label: 'Journeys', path: '/journeys', headingPattern: /^Guided Journeys$/ },
  { label: 'Learn & Grow', path: '/learn', headingPattern: /^Learn & Grow$/ },
  { label: 'Take a Break', path: '/break', headingPattern: /^Take a Break$/ },
  { label: 'Find Support', path: '/support', headingPattern: /^Find Support$/ },
  { label: 'Settings', path: '/settings', headingPattern: /^Settings$/ },
];

test.describe('Dashboard Navigation, Theme Persistence & Support Directory', () => {
  test('navigates across all 12 PGA sections with active sidebar state and support FAQs', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    const aside = page.getByRole('complementary', { name: 'Primary Navigation' });

    // Expand and collapse sidebar
    await aside.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(
      aside.getByRole('button', { name: 'Collapse sidebar' })
    ).toBeVisible();
    await aside.getByRole('button', { name: 'Collapse sidebar' }).click();

    for (const route of SIDEBAR_ROUTES) {
      const navButton = aside.getByRole('button', { name: route.label });
      await navButton.click();
      await expect(page).toHaveURL(new RegExp(`${route.path}$`));
      await expect(navButton).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('header h1')).toHaveText(route.headingPattern);
    }

    // Verify Find Support helpline directory & FAQ accordion interaction
    await aside.getByRole('button', { name: 'Find Support' }).click();
    await expect(
      page.getByText('Important Care & Safety Notice')
    ).toBeVisible();
    await expect(
      page.getByText('Emergency & 24/7 Crisis Services (India)')
    ).toBeVisible();
    await page
      .getByRole('button', { name: /When should I call 112/i })
      .click();
    await expect(
      page.getByText(/Tele-MANAS \(14416 or 1-800-891-4416\)/i)
    ).toBeVisible();

    await captureScreenshot(page, testInfo, 'find-support-page');
    expect(errors).toEqual([]);
  });

  test('toggles dark/light theme with reload persistence and opens notifications popover', async ({
    page,
  }, testInfo) => {
    await loginAsPrimaryUser(page);

    // Toggle dark mode from top navbar
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(
      page.getByRole('button', { name: 'Switch to light theme' })
    ).toBeVisible();

    const htmlRoot = page.locator('html');
    const dashboardShell = page.locator('.dashboard');
    await expect(htmlRoot).toHaveClass(/\bdark\b/);
    await expect(dashboardShell).toHaveClass(/\bdark\b/);

    await captureScreenshot(page, testInfo, 'dashboard-dark-theme');

    // Reload verifies theme persistence in localStorage
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Switch to light theme' })
    ).toBeVisible();
    await expect(htmlRoot).toHaveClass(/\bdark\b/);
    await expect(dashboardShell).toHaveClass(/\bdark\b/);

    // Toggle back to light theme
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(
      page.getByRole('button', { name: 'Switch to dark theme' })
    ).toBeVisible();

    // Open Notifications menu & mark all read
    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(page.getByText('Notifications', { exact: true })).toBeVisible();
    const markAll = page.getByRole('button', { name: 'Mark all read' });
    if (await markAll.isVisible()) {
      await markAll.click();
    }
  });
});
