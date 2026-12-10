import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Learn & Grow, Take a Break, and Settings / Profile Persistence', () => {
  test('filters Learn & Grow resources, bookmarks, reads article, marks completed, and persists on reload', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'Learn & Grow' })
      .click();
    await expect(page).toHaveURL(/\/learn$/);

    // Search & filter
    await page.getByLabel('Search learning resources').fill('Focus');
    const readGuideButtons = page.getByRole('button', { name: 'Read Guide' });
    await expect(readGuideButtons.first()).toBeVisible();

    // Open guide reader view
    await readGuideButtons.first().click();
    await expect(page.getByRole('button', { name: 'Back to Guides' })).toBeVisible();
    await expect(page.getByText('Key Practical Takeaways')).toBeVisible();

    // Bookmark and mark read
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Bookmarked', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Mark as Read', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeVisible();

    await captureScreenshot(page, testInfo, 'learn-grow-article-detail');

    await page.getByRole('button', { name: 'Back to Guides' }).click();
    await page.getByLabel('Search learning resources').fill('');

    await expect(page.getByRole('button', { name: /Bookmarked \(1\)/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Completed \(1\)/i })).toBeVisible();

    // Reload persists learning progress in Supabase
    await page.reload();
    await expect(page.getByRole('button', { name: /Bookmarked \(1\)/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('button', { name: /Completed \(1\)/i })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('operates Take a Break breathing exercise, Pomodoro timer, grounding steps, and mindfulness prompts', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'Take a Break' })
      .click();
    await expect(page).toHaveURL(/\/break$/);

    // Guided breathing duration + start/pause/reset
    await page.getByRole('button', { name: '1m', exact: true }).click();
    await expect(page.getByText('01:00')).toBeVisible();
    await page.getByRole('button', { name: 'Start Breathing' }).click();
    await expect(page.getByText('Inhale Slowly')).toBeVisible();
    await expect(page.getByText(/Session time left:/i)).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).first().click();
    await page.getByRole('button', { name: 'Reset', exact: true }).first().click();
    await expect(page.getByText('Ready', { exact: true })).toBeVisible();

    // Pomodoro presets + start/pause/reset
    await page.getByRole('button', { name: 'Short Break (5m)' }).click();
    await expect(page.getByText('05:00')).toBeVisible();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Pause' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).first().click();
    await page.getByRole('button', { name: 'Reset', exact: true }).nth(1).click();
    await expect(page.getByText('05:00')).toBeVisible();

    // 5-4-3-2-1 Grounding steps
    for (const label of [
      /5 Things You See/i,
      /4 Things You Feel/i,
      /3 Things You Hear/i,
      /2 Things You Smell/i,
      /1 Things You Appreciate/i,
    ]) {
      await page.getByRole('button', { name: label }).click();
    }
    await expect(page.getByRole('button', { name: 'Reset (5/5)' })).toBeVisible();

    // Mindfulness prompt cycle
    const promptBefore = await page
      .locator('p')
      .filter({ hasText: /shoulders|feet away|water|tomorrow|breaths/i })
      .first()
      .innerText();
    await page.getByRole('button', { name: 'Next mindfulness prompt' }).click();
    const promptAfter = await page
      .locator('p')
      .filter({ hasText: /shoulders|feet away|water|tomorrow|breaths/i })
      .first()
      .innerText();
    expect(promptAfter).not.toEqual(promptBefore);

    await captureScreenshot(page, testInfo, 'take-a-break-interactive');
    expect(errors).toEqual([]);
  });

  test('validates, updates, and persists Profile & Settings across browser reload', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'Settings' })
      .click();
    await expect(page).toHaveURL(/\/settings$/);

    // Profile validation: empty Display Name
    await page.locator('#settings-name').fill('');
    await page.getByRole('button', { name: 'Save Profile Changes' }).click();
    await expect(page.getByText('Name cannot be empty.')).toBeVisible();

    // Update profile fields in Supabase profiles table
    const nextName = 'AaravUpdated Test';
    const nextFocus = 'Steady Focus & Wellness';
    const nextBio = 'Automated E2E verification bio';

    await page.getByRole('button', { name: 'Select avatar color #C3C7F4' }).click();
    await page.locator('#settings-name').fill(nextName);
    await page.locator('#settings-focus').fill(nextFocus);
    await page.locator('#settings-bio').fill(nextBio);
    await page.getByRole('button', { name: 'Save Profile Changes' }).click();

    await expect(page.getByText('Profile Saved')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'User profile menu' })).toContainText(
      'AaravUpdated'
    );

    // Language & Appearance theme settings
    await page.locator('#settings-lang').selectOption('English (Global)');
    await page.getByRole('button', { name: /Calm Night/i }).click();
    await expect(page.locator('.dashboard')).toHaveClass(/\bdark\b/);

    await captureScreenshot(page, testInfo, 'settings-updated-dark');

    // Reload verifies Supabase profile fields + local theme & language preferences persist
    await page.reload();
    await expect(page.locator('#settings-name')).toHaveValue(nextName, {
      timeout: 15_000,
    });
    await expect(page.locator('#settings-focus')).toHaveValue(nextFocus);
    await expect(page.locator('#settings-bio')).toHaveValue(nextBio);
    await expect(page.locator('#settings-lang')).toHaveValue('English (Global)');
    await expect(page.locator('.dashboard')).toHaveClass(/\bdark\b/);

    // Reset theme back to light for cleanliness
    await page.getByRole('button', { name: /Light Pastel/i }).click();
    await expect(page.locator('.dashboard')).not.toHaveClass(/\bdark\b/);

    expect(errors).toEqual([]);
  });
});
