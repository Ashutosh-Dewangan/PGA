import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { getSupabaseAdmin } from '../../backend/src/config/supabase.js';
import { captureScreenshot, trackPageErrors } from '../support/helpers.js';

test.describe('Authentication: Login, Signup, Validation & Logout', () => {
  test('redirects unauthenticated visitors from protected routes to Login', async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    await page.goto('/goals');
    await expect(page).toHaveURL(/\/login$/);
    expect(errors).toEqual([]);
  });

  test('validates Login form inputs, invalid credentials, and Forgot Password modal', async ({
    page,
  }, testInfo) => {
    await page.goto('/login');

    // Validation: invalid email
    await page.locator('#login-email').fill('not-an-email');
    await page.locator('#login-password').fill('123456');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Please enter a valid email address.'
    );

    // Validation: short password
    await page.locator('#login-email').fill('valid@example.com');
    await page.locator('#login-password').fill('123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Password must be at least 6 characters.'
    );

    // Real Supabase invalid login error state
    await page.locator('#login-email').fill(`pga.e2e.nonexistent.${Date.now()}@example.com`);
    await page.locator('#login-password').fill('WrongPass!123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      /Incorrect email or password|Invalid login credentials/i,
      { timeout: 15_000 }
    );

    await captureScreenshot(page, testInfo, 'login-invalid-error');

    // Password visibility toggle
    const pwdInput = page.locator('#login-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');

    // Forgot password validation (empty input triggers React email validation cleanly)
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    const resetDialog = page.getByRole('dialog');
    await expect(resetDialog.getByText('Reset Password')).toBeVisible();
    await resetDialog.locator('input[type="email"]').fill('');
    await resetDialog.getByRole('button', { name: 'Send Reset Link' }).click();
    await expect(resetDialog.getByText('Please enter a valid email address.')).toBeVisible();
    await resetDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(resetDialog).toBeHidden();
  });

  test('validates Signup form fields and handles signup flow cleanly', async ({
    page,
  }, testInfo) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Create an account' }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByRole('heading', { name: 'Start your PGA journey' })
    ).toBeVisible();

    // 1. Name validation
    await page.locator('#signup-name').fill('A');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Please enter your name (at least 2 characters).'
    );

    // 2. Email validation
    await page.locator('#signup-name').fill('Riya Sharma');
    await page.locator('#signup-email').fill('invalid-email');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Please enter a valid email address.'
    );

    // 3. Password length validation
    const signupEmail = `pga.e2e.signup.${Date.now()}.${Math.floor(Math.random() * 1000)}@example.com`;
    await page.locator('#signup-email').fill(signupEmail);
    await page.locator('#signup-password').fill('123');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Password must be at least 6 characters.'
    );

    // 4. Password mismatch validation
    await page.locator('#signup-password').fill('TestPass!123');
    await page.locator('#signup-confirm').fill('DifferentPass!123');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('alert')).toContainText('Passwords do not match.');

    // 5. Terms acceptance validation
    await page.locator('#signup-confirm').fill('TestPass!123');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Please accept the terms & privacy notice to continue.'
    );

    // 6. Valid signup submission (intercept /auth/v1/signup so repeated runs never hit Supabase SMTP rate limits/bounces)
    let capturedSignupPayload = null;
    await page.route('**/auth/v1/signup*', async (route) => {
      capturedSignupPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: crypto.randomUUID(),
          aud: 'authenticated',
          role: 'authenticated',
          email: signupEmail,
          confirmation_sent_at: new Date().toISOString(),
          user_metadata: capturedSignupPayload?.data || { full_name: 'Riya Sharma' },
          identities: [{ id: 'mock-id', provider: 'email' }],
        }),
      });
    });

    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible({
      timeout: 15_000,
    });
    expect(capturedSignupPayload?.email).toBe(signupEmail);
    expect(capturedSignupPayload?.data?.full_name).toBe('Riya Sharma');
    await expect(
      page.getByRole('button', { name: 'Go to Sign In' })
    ).toBeVisible();

    await captureScreenshot(page, testInfo, 'signup-complete');
  });

  test('logs in with an isolated account, persists session on reload, and logs out securely', async ({
    page,
  }, testInfo) => {
    // Provision an isolated per-test account so logout does not revoke other suites' tokens
    const admin = getSupabaseAdmin();
    const email = `pga.e2e.auth.${Date.now()}.${Math.floor(Math.random() * 1000)}@example.com`;
    const password = `PgaAuth!${crypto.randomUUID().slice(0, 10)}`;

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: 'Meera Nair', name: 'Meera Nair' },
    });
    expect(error).toBeNull();
    const tempUserId = data.user.id;

    try {
      await page.goto('/login');
      await page.locator('#login-email').fill(email);
      await page.locator('#login-password').fill(password);
      await page.getByRole('button', { name: /Sign In/i }).click();

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page.locator('header h1')).toContainText('Meera');

      // Reload verifies persisted Supabase session
      await page.reload();
      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page.locator('header h1')).toContainText('Meera');

      await captureScreenshot(page, testInfo, 'authenticated-dashboard');

      // Logout via user profile menu
      await page.getByRole('button', { name: 'User profile menu' }).click();
      await page.getByRole('button', { name: 'Logout' }).first().click();

      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

      // Reload protected path verifies user cannot access without session
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/\/login$/);
    } finally {
      await admin.auth.admin.deleteUser(tempUserId).catch(() => {});
    }
  });
});
