import { test, expect } from '@playwright/test';

test('simple admin login test', async ({ page }) => {
  // Navigate to login
  await page.goto('http://localhost:3000/login');

  // Fill in credentials
  await page.fill('input#email', 'admin@gux.tech');
  await page.fill('input#password', 'Test123!');

  // Click login and wait
  await page.click('button[type="submit"]');

  // Wait a bit and check the result
  await page.waitForTimeout(5000);

  const currentURL = page.url();
  console.log('Current URL:', currentURL);

  if (currentURL.includes('/dashboard')) {
    console.log('✅ Login successful!');
  } else {
    console.log('❌ Login failed - still on login page');
    const errorMsg = await page.locator('.text-red-500').textContent().catch(() => 'No error message');
    console.log('Error:', errorMsg);
  }

  // For visual inspection
  await page.waitForTimeout(10000);
});