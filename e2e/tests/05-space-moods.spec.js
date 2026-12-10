import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('My Space (Journal, Notes, Reflection) & My Progress (Mood Tracking)', () => {
  test('validates, creates, edits, searches, persists, and deletes Journal entries', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'My Space' })
      .click();
    await expect(page).toHaveURL(/\/space$/);

    // Validation checks
    await page.getByRole('button', { name: 'New Journal Entry' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Save Entry' }).click();
    await expect(
      dialog.getByText('Please add a title for your journal entry.')
    ).toBeVisible();

    const jTitle = `E2E Evening Reflection ${Date.now()}`;
    const jUpdated = `${jTitle} Revised`;
    await dialog.locator('#journal-title').fill(jTitle);
    await dialog.getByRole('button', { name: 'Save Entry' }).click();
    await expect(
      dialog.getByText('Please write a few thoughts before saving.')
    ).toBeVisible();

    // Create entry
    await dialog.getByRole('button', { name: /Focused/i }).click();
    await dialog
      .locator('#journal-content')
      .fill('Completed my focus block smoothly today.');
    await dialog.getByRole('button', { name: 'Save Entry' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: jTitle })).toBeVisible();

    // Edit entry
    await page.getByRole('button', { name: `Edit ${jTitle}` }).click();
    await dialog.locator('#journal-title').fill(jUpdated);
    await dialog.getByRole('button', { name: /Grateful/i }).click();
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: jUpdated })).toBeVisible();

    // Search & Mood filter
    await page.getByLabel('Filter journal by mood').selectOption('Grateful');
    await expect(page.getByRole('heading', { name: jUpdated })).toBeVisible();
    await page.getByLabel('Search journal entries').fill('no-such-journal-term');
    await expect(page.getByText('No entries match your filter')).toBeVisible();
    await page.getByLabel('Search journal entries').fill('');
    await page.getByLabel('Filter journal by mood').selectOption('All');

    await captureScreenshot(page, testInfo, 'myspace-journal-crud');

    // Reload persistence & delete cleanup
    await page.reload();
    await expect(page.getByRole('heading', { name: jUpdated })).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: `Delete ${jUpdated}` }).click();
    await expect(page.getByRole('heading', { name: jUpdated })).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('validates, creates, pins, edits, persists, and deletes Notes and Daily Reflection', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'My Space' })
      .click();

    await page.getByRole('tab', { name: 'Notes' }).click();
    await page.getByRole('button', { name: 'New Note' }).click();

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Add Note' }).click();
    await expect(dialog.getByText('Please enter a note title.')).toBeVisible();

    const noteTitle = `E2E Revision Note ${Date.now()}`;
    const noteUpdated = `${noteTitle} Edited`;

    await dialog.locator('#note-title').fill(noteTitle);
    await dialog.locator('#note-category').selectOption('Productivity');
    await dialog.getByLabel('Pin important note').check();
    await dialog.locator('#note-content').fill('Review React hooks patterns tomorrow.');
    await dialog.getByRole('button', { name: 'Add Note' }).click();
    await expect(dialog).toBeHidden();

    await expect(page.getByRole('heading', { name: noteTitle })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unpin note' })).toBeVisible();

    // Edit note & unpin
    await page.getByRole('button', { name: `Edit ${noteTitle}` }).click();
    await dialog.locator('#note-title').fill(noteUpdated);
    await dialog.getByLabel('Pin important note').uncheck();
    await dialog.getByRole('button', { name: 'Save Note' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: noteUpdated })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pin note' })).toBeVisible();

    // Save Daily Reflection
    await page.getByRole('tab', { name: 'Daily Reflection' }).click();
    const gratitudeText = `E2E grateful tea break ${Date.now()}`;
    await page.locator('#ref-gratitude').fill(gratitudeText);
    await page.locator('#ref-went-well').fill('Stayed consistent with study goals.');
    await page.locator('#ref-improve').fill('Start resting earlier.');
    await page.locator('#ref-feeling').fill('Calm and grounded');
    await page.getByRole('button', { name: /Save Today's Reflection/i }).click();
    await expect(page.getByText('Saved!', { exact: true })).toBeVisible();

    await captureScreenshot(page, testInfo, 'myspace-notes-reflection');

    // Reload verifies Notes & Reflection persistence in Supabase
    await page.reload();
    await page.getByRole('tab', { name: 'Notes' }).click();
    await expect(page.getByRole('heading', { name: noteUpdated })).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: `Delete ${noteUpdated}` }).click();
    await expect(page.getByRole('heading', { name: noteUpdated })).toBeHidden();

    await page.getByRole('tab', { name: 'Daily Reflection' }).click();
    await expect(page.locator('#ref-gratitude')).toHaveValue(gratitudeText);

    expect(errors).toEqual([]);
  });

  test('logs daily mood check-in, renders Recharts analytics, persists across reload, and deletes mood entry', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'My Progress' })
      .click();
    await expect(page).toHaveURL(/\/progress$/);

    const moodNote = `E2E calm walk ${Date.now()}`;
    await page.getByRole('button', { name: /Focused/i }).click();
    await page.getByLabel('Optional mood note').fill(moodNote);
    await page.getByRole('button', { name: 'Log Mood Check-in' }).click();

    await expect(page.getByText('Logged!')).toBeVisible();
    await expect(page.getByText(moodNote)).toBeVisible();
    await expect(page.getByText('Mood History (1)')).toBeVisible();

    // Timeframe toggle & Recharts SVG rendering
    await page.getByRole('button', { name: 'Monthly (30 Days)' }).click();
    await expect(
      page.getByRole('heading', { name: /Monthly Mood Check-in Trend/i })
    ).toBeVisible();
    await expect(page.locator('.recharts-responsive-container svg').first()).toBeVisible();

    await captureScreenshot(page, testInfo, 'my-progress-mood-charts');

    // Reload persistence & delete cleanup
    await page.reload();
    await expect(page.getByText(moodNote)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /Delete mood entry from/i }).first().click();
    await expect(page.getByText(moodNote)).toBeHidden();

    expect(errors).toEqual([]);
  });
});
