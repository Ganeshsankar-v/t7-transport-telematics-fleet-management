import { expect, test } from '@playwright/test';

// Smoke tests for the public entry point. The API is never reached: the login
// call is mocked with synthetic data.

test('an unauthenticated visit lands on the sign-in page', async ({ page }) => {
  await page.goto('/teams');

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('sign in stays disabled until email and password are filled', async ({ page }) => {
  await page.goto('/login');
  const submit = page.getByRole('button', { name: 'Sign in' });

  await expect(submit).toBeDisabled();
  await page.getByLabel('Email').fill('test.user@example.com');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Password').fill('not-a-real-password');
  await expect(submit).toBeEnabled();
});

test('a rejected sign-in shows an error and stays on the page', async ({ page }) => {
  await page.route('**/auth/login', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ statusCode: 401, message: 'Invalid credentials' }),
    }),
  );
  await page.goto('/login');

  await page.getByLabel('Email').fill('test.user@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
