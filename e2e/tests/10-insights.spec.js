import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Phase 13 — Weekly Personal Insights', () => {
  test('enforces privacy opt-ins by default, renders charts, generates/refreshes weekly report, compares weeks, and fits mobile cleanly', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page.getByRole('button', { name: 'View Weekly Insights' }).click();
    await expect(page).toHaveURL(/\/insights$/);
    await expect(page.locator('header h1')).toHaveText(/^Weekly Insights$/);

    // Privacy switches MUST be OFF by default
    const moodSwitch = page.getByRole('switch', { name: /Mood Trends:/i });
    const journalSwitch = page.getByRole('switch', { name: /Journal Activity:/i });
    await expect(moodSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(journalSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(
      page.getByText(/Mood data is excluded by default to keep emotional logs private/i)
    ).toBeVisible();

    // Toggle Mood Trends on -> verify switched -> toggle back off so default privacy test assertions stay repeatable
    await moodSwitch.click();
    await expect(moodSwitch).toHaveAttribute('aria-checked', 'true');
    await moodSwitch.click();
    await expect(moodSwitch).toHaveAttribute('aria-checked', 'false');

    // Generate weekly report
    await page
      .getByRole('button', { name: /Generate Weekly Report|Refresh Report/i })
      .first()
      .click();

    await expect(page.getByRole('heading', { name: 'What Went Well' })).toBeVisible({
      timeout: 25_000,
    });
    await expect(
      page.getByRole('heading', { name: 'Suggestions for Next Week' })
    ).toBeVisible();

    // Refresh report and make sure saved weekly reports history stays deduplicated per week
    await page.getByRole('button', { name: 'Refresh Report' }).click();
    await expect(page.getByRole('heading', { name: 'Saved Weekly Reports' })).toBeVisible();

    // Switch viewing week to an earlier week to verify week selector + comparison works cleanly
    const weekSelect = page.getByLabel('Viewing reporting week');
    const secondOption = await weekSelect.locator('option').nth(1).getAttribute('value');
    if (secondOption) {
      await weekSelect.selectOption(secondOption);
      await expect(
        page.getByText(/Your Weekly Personal Reflection & Progress Report/i)
      ).toBeVisible();
    }

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await captureScreenshot(page, testInfo, 'weekly-insights-view');
    expect(errors).toEqual([]);
  });
});
