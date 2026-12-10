import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Tasks & Goals CRUD, Filtering, Validation & Reload Persistence', () => {
  test('creates, toggles, persists across reload, and deletes a dashboard task', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    const taskTitle = `E2E Read 15 pages ${Date.now()}`;
    const taskInput = page.getByLabel('Add quick task');
    const addBtn = page.getByRole('button', { name: 'Add task', exact: true });

    // Submit button disabled when empty
    await expect(addBtn).toBeDisabled();

    // Create task
    await taskInput.fill(taskTitle);
    await expect(addBtn).toBeEnabled();
    await addBtn.click();

    const taskRowBtn = page.locator('.task-item', { hasText: taskTitle });
    await expect(taskRowBtn).toBeVisible();
    await expect(page.locator('.task-ring')).toContainText('0/1');

    // Toggle completed
    await taskRowBtn.click();
    await expect(taskRowBtn).toHaveClass(/completed/);
    await expect(page.locator('.task-ring')).toContainText('1/1');

    // Reload browser and confirm task & completion state persist
    await page.reload();
    const persistedTaskBtn = page.locator('.task-item', { hasText: taskTitle });
    await expect(persistedTaskBtn).toBeVisible({ timeout: 15_000 });
    await expect(persistedTaskBtn).toHaveClass(/completed/);
    await expect(page.locator('.task-ring')).toContainText('1/1');

    await captureScreenshot(page, testInfo, 'dashboard-tasks-persisted');

    // Delete task and confirm removal persists
    await page.getByRole('button', { name: `Delete task ${taskTitle}` }).click();
    await expect(persistedTaskBtn).toBeHidden();

    await page.reload();
    await expect(page.locator('.task-item', { hasText: taskTitle })).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('validates, creates, edits, filters, completes, persists, and deletes goals', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page
      .getByRole('complementary', { name: 'Primary Navigation' })
      .getByRole('button', { name: 'My Goals' })
      .click();
    await expect(page).toHaveURL(/\/goals$/);

    // Open Create Goal modal & test empty title validation
    await page.getByRole('button', { name: 'Add Goal' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Create Goal' }).click();
    await expect(dialog.getByText('Please enter a goal title.')).toBeVisible();

    // Create goal
    const initialTitle = `E2E System Design Goal ${Date.now()}`;
    const updatedTitle = `${initialTitle} Updated`;

    await dialog.locator('#goal-title').fill(initialTitle);
    await dialog.locator('#goal-desc').fill('Practice architecture diagrams twice weekly.');
    await dialog.locator('#goal-cat').selectOption('Career');
    await dialog.locator('#goal-priority').selectOption('High');
    await dialog.locator('#goal-deadline').fill('2026-12-28');
    await dialog.getByRole('button', { name: 'Create Goal' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: initialTitle })).toBeVisible();

    // Edit goal
    await page.getByRole('button', { name: `Edit goal ${initialTitle}` }).click();
    await expect(dialog).toBeVisible();
    await dialog.locator('#goal-title').fill(updatedTitle);
    await dialog.locator('#goal-priority').selectOption('Low');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();

    // Mark goal completed and verify filters + search
    await page
      .getByRole('button', { name: `Mark "${updatedTitle}" completed` })
      .click();
    await expect(
      page.getByRole('button', { name: `Mark "${updatedTitle}" active` })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Active', exact: true }).click();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeHidden();

    await page.getByRole('button', { name: 'Completed', exact: true }).click();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();

    await page.getByLabel('Search goals').fill('nonexistent-query-xyz');
    await expect(page.getByText('No goals match these filters')).toBeVisible();
    await page.getByLabel('Search goals').fill('');
    await page.getByRole('button', { name: 'All', exact: true }).click();

    await captureScreenshot(page, testInfo, 'goals-crud-completed');

    // Reload browser and verify edited & completed state persists from Supabase
    await page.reload();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.getByRole('button', { name: `Mark "${updatedTitle}" active` })
    ).toBeVisible();

    // Delete goal and verify deletion persists
    await page.getByRole('button', { name: `Delete goal ${updatedTitle}` }).click();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeHidden();
    await page.reload();
    await expect(page.getByRole('heading', { name: updatedTitle })).toBeHidden();

    expect(errors).toEqual([]);
  });
});
