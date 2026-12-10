import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

async function sendAndExpectGeminiReply(page, text, expectedAiCount) {
  const input = page.getByLabel('Message AI Companion');
  await expect(input).toBeEnabled();
  await input.fill(text);
  await page.getByRole('button', { name: 'Send message' }).click();

  // Wait for user message to render and typing cycle to finish
  await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Thinking...')).toBeHidden({ timeout: 30_000 });
  await expect(input).toBeEnabled({ timeout: 30_000 });

  const alertBox = page.getByRole('alert');
  if (await alertBox.isVisible()) {
    throw new Error(`AI Companion displayed error: ${await alertBox.innerText()}`);
  }

  // AI reply bubbles use justify-start with rounded-tl-sm
  const aiBubbles = page.locator('div.rounded-2xl.rounded-tl-sm');
  await expect(aiBubbles).toHaveCount(expectedAiCount, { timeout: 15_000 });
  const replyText = (await aiBubbles.last().innerText()).trim();
  expect(replyText.length).toBeGreaterThan(10);
}

test.describe('AI Companion: All 3 Modes, Context Opt-In, Persistence & Error States', () => {
  test('supports Emotional Support, Personal Guidance, and Productivity Assistant modes with reload persistence', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'AI Companion' })
      .click();
    await expect(page).toHaveURL(/\/companion$/);

    // Personal Context must default to Off
    const contextToggleBtn = page.getByRole('button', { name: /Personal Context:/i });
    await expect(contextToggleBtn).toContainText('Personal Context: Off');

    // Toggle opt-in panel on and inspect categories
    await contextToggleBtn.click();
    const optInCheckbox = page.getByLabel(
      'Allow Companion to reference selected PGA personal data'
    );
    await expect(optInCheckbox).not.toBeChecked();
    await optInCheckbox.check();
    await expect(page.getByLabel('Tasks', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Private Journal (Opt-in)')).toBeVisible();
    // Leave disabled by default during baseline mode checks
    await optInCheckbox.uncheck();
    await contextToggleBtn.click();
    await expect(contextToggleBtn).toContainText('Personal Context: Off');

    // Mode 1: Emotional Support
    const tablist = page.getByRole('tablist', { name: 'AI Companion modes' });
    await tablist.getByRole('tab', { name: 'Emotional Support' }).click();
    await expect(
      tablist.getByRole('tab', { name: 'Emotional Support' })
    ).toHaveAttribute('aria-selected', 'true');
    await sendAndExpectGeminiReply(
      page,
      'I feel slightly overwhelmed before my exam. Give one calming sentence.',
      1
    );

    // Mode 2: Personal Guidance
    await tablist.getByRole('tab', { name: 'Personal Guidance' }).click();
    await expect(
      tablist.getByRole('tab', { name: 'Personal Guidance' })
    ).toHaveAttribute('aria-selected', 'true');
    await sendAndExpectGeminiReply(
      page,
      'Based on what I just said, suggest one practical next step.',
      2
    );

    // Mode 3: Productivity Assistant
    await tablist.getByRole('tab', { name: 'Productivity Assistant' }).click();
    await expect(
      tablist.getByRole('tab', { name: 'Productivity Assistant' })
    ).toHaveAttribute('aria-selected', 'true');
    await sendAndExpectGeminiReply(
      page,
      'Break a 30-minute study block into two tiny tasks.',
      3
    );

    await captureScreenshot(page, testInfo, 'companion-all-three-modes');

    // Reload and verify conversation + all 3 AI replies persist from Supabase
    await page.reload();
    await expect(page).toHaveURL(/\/companion$/);
    await expect(
      page.getByText('I feel slightly overwhelmed before my exam. Give one calming sentence.')
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('div.rounded-2xl.rounded-tl-sm')).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test('displays error banner and prevents fake assistant message when backend AI returns an error', async ({
    page,
  }, testInfo) => {
    await loginAsPrimaryUser(page);
    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'AI Companion' })
      .click();

    await page.getByRole('button', { name: 'New Conversation' }).click();
    await expect(
      page.getByText("Ready when you are. Tell me what's on your mind", { exact: false })
    ).toBeVisible();

    const aiBubblesBefore = await page.locator('div.rounded-2xl.rounded-tl-sm').count();

    // Intercept POST /api/companion/chat to test frontend error-handling path cleanly
    await page.route('**/api/companion/chat', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Simulated AI provider unavailable.' }),
      });
    });

    await page.getByLabel('Message AI Companion').fill('Check error resilience');
    await page.getByRole('button', { name: 'Send message' }).click();

    const alertBox = page.getByRole('alert');
    await expect(alertBox).toBeVisible({ timeout: 15_000 });
    await expect(alertBox).toContainText(/Simulated AI provider unavailable|unavailable/i);

    // Must not append a fake assistant reply on failure
    await expect(page.locator('div.rounded-2xl.rounded-tl-sm')).toHaveCount(
      aiBubblesBefore
    );

    await captureScreenshot(page, testInfo, 'companion-error-state');
  });
});
