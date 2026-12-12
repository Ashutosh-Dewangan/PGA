import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Phase 14 — Guided Personal Journeys', () => {
  test('previews, starts, completes day, saves reflection to Journal, calls AI help, pauses/resumes/abandons/restarts, and persists cleanly', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page.getByRole('button', { name: /Explore Journeys|Continue Journey/i }).click();
    await expect(page).toHaveURL(/\/journeys$/);
    await expect(page.locator('header h1')).toHaveText(/^Guided Journeys$/);

    // Library renders all 6 programmes
    for (const title of [
      '7 Days of Self-Discovery',
      '14 Days of Better Habits',
      '21 Days of Building Confidence',
      '7 Days of Overcoming Procrastination',
      '14 Days of Academic Discipline',
      '7 Days of Personal Reflection',
    ]) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    }

    // Preview details modal & Start "7 Days of Self-Discovery" (first library card)
    await page.getByRole('button', { name: 'Preview Details' }).first().click();

    const previewDialog = page.getByRole('dialog');
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.getByText('What You Will Learn')).toBeVisible();
    await previewDialog
      .getByRole('button', { name: /Start 7 Days of Self-Discovery/i })
      .click();

    // Should now display Active Journey Day 1 workspace
    await expect(page.getByText(/Day 1 of 7/i)).toBeVisible();

    const reflectionText = `E2E Journey reflection ${Date.now()}: Steady mornings help my focus.`;
    await page.getByPlaceholder('Write honestly in your own words...').fill(reflectionText);

    // Request AI assistance on Day 1
    await page.getByRole('button', { name: 'Explain Activity' }).click();
    await expect(page.getByText('Activity Explanation')).toBeVisible({ timeout: 25_000 });

    // Save explicitly to My Journal
    await page.getByRole('button', { name: 'Save Reflection to Journal' }).click();
    await expect(
      page.getByText(/Saved explicitly to your private Journal in My Space/i)
    ).toBeVisible({ timeout: 10_000 });

    // Mark Day 1 complete (advances to Day 2)
    await page.getByRole('button', { name: /Complete Day 1/i }).click();
    await expect(page.getByText(/1 \/ 7 days done/i)).toBeVisible();
    await expect(page.getByText(/Day 2 of 7/i)).toBeVisible();

    // Pause -> Resume -> Reload persistence check
    await page.getByRole('button', { name: 'Pause' }).first().click();
    await expect(page.getByText(/This journey is currently paused/i)).toBeVisible();
    await page.getByRole('button', { name: 'Resume' }).first().click();
    await expect(page.getByText(/This journey is currently paused/i)).toBeHidden();

    await page.reload();
    await expect(page.locator('header h1')).toHaveText(/^Guided Journeys$/);
    await expect(page.getByText(/1 \/ 7 days done/i)).toBeVisible();

    // Abandon & Restart clean lifecycle
    await page.getByRole('button', { name: 'Abandon' }).first().click();
    await expect(page.getByRole('heading', { name: 'Journey History' })).toBeVisible();
    await page.getByRole('button', { name: /Restart/i }).first().click();
    await expect(page.getByText(/Day 1 of 7/i)).toBeVisible();

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await captureScreenshot(page, testInfo, 'guided-journeys-view');
    expect(errors).toEqual([]);
  });
});
