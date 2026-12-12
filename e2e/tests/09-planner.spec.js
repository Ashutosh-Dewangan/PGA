import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Phase 12 — AI Daily Planner', () => {
  test('generates schedule, handles commitments, manual edits, overlap resolution, persistence, and mobile responsiveness', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    // Navigate from Dashboard PGA Hub button
    await page.getByRole('button', { name: 'Open Daily Planner' }).click();
    await expect(page).toHaveURL(/\/planner$/);
    await expect(page.locator('header h1')).toHaveText(/^Daily Planner$/);

    // Pick an isolated test date in the future so repeated runs remain clean
    const planDate = '2026-12-28';
    await page.getByLabel('Plan date').fill(planDate);

    // Add a fixed commitment
    await page.getByLabel('Commitment title').fill('Afternoon Seminar');
    await page.getByLabel('Commitment start time').fill('13:00');
    await page.getByLabel('Commitment end time').fill('14:00');
    await page.getByRole('button', { name: 'Add commitment' }).click();
    await expect(page.getByText(/Afternoon Seminar \(13:00–14:00\)/)).toBeVisible();

    // Generate schedule (works smoothly with Gemini live or deterministic backend/client fallback)
    await page.getByRole('button', { name: /Generate AI Plan|Regenerate AI Plan/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Afternoon Seminar' })
    ).toBeVisible({ timeout: 25_000 });

    // Add an overlapping manual activity intentionally to verify conflict alert + resolution
    await page.getByRole('button', { name: 'Add Activity' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByLabel('Activity Title').fill('Custom Revision Block');
    await modal.getByLabel('Start Time').fill('13:15');
    await modal.getByLabel('End Time').fill('14:15');
    await modal.getByRole('button', { name: 'Add to Schedule' }).click();

    await expect(
      page.getByRole('heading', { name: 'Custom Revision Block' })
    ).toBeVisible();
    await expect(page.getByText(/Time slot overlap detected/i)).toBeVisible();
    await page.getByRole('button', { name: 'Auto-Resolve Overlaps' }).click();
    await expect(page.getByText(/Time slot overlap detected/i)).toBeHidden();

    // Mark Custom Revision Block completed and reload to verify persistence
    await page
      .getByRole('button', { name: /Mark Custom Revision Block completed/i })
      .click();
    await expect(
      page.getByRole('button', { name: /Mark Custom Revision Block pending/i })
    ).toBeVisible();

    await page.reload();
    await expect(page.locator('header h1')).toHaveText(/^Daily Planner$/);
    await page.getByLabel('Plan date').fill(planDate);
    await expect(
      page.getByRole('heading', { name: 'Custom Revision Block' })
    ).toBeVisible();

    // Delete the custom block cleanly
    await page
      .getByRole('button', { name: /Delete Custom Revision Block/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Custom Revision Block' })
    ).toBeHidden();

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await captureScreenshot(page, testInfo, 'daily-planner-view');
    expect(errors).toEqual([]);
  });
});
