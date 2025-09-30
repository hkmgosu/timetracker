import { test, expect } from '@playwright/test';

test('NextAuth Admin Login → Dashboard → KPIs Visual Test', async ({ page }) => {
  console.log('🎬 Starting NextAuth Admin Visual Test');

  // Navigate to login
  await page.goto('/');
  await page.waitForURL('**/login');
  
  console.log('📍 Step 1: Login page loaded');
  await page.screenshot({ path: 'test-results/01-login-page.png' });
  
  // Fill login form
  await page.fill('input#email', 'admin@gux.tech');
  await page.fill('input#password', 'Test123!');
  
  console.log('📍 Step 2: Credentials filled');
  await page.screenshot({ path: 'test-results/02-login-filled.png' });
  
  // Submit login
  await page.click('button[type="submit"]');
  
  console.log('📍 Step 3: Login submitted, waiting for dashboard...');
  
  // Wait for dashboard
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  
  // Wait for dashboard content to load
  await expect(page.locator('h1')).toContainText('Dashboard');
  
  console.log('📍 Step 4: Dashboard loaded successfully!');
  await page.screenshot({ path: 'test-results/03-dashboard-loaded.png' });
  
  // Wait for KPIs to load (look for dashboard cards)
  await page.waitForSelector('[class*="card"]', { timeout: 10000 });
  
  console.log('📍 Step 5: KPIs and dashboard cards visible');
  await page.screenshot({ path: 'test-results/04-dashboard-kpis.png' });
  
  // Test navigation to reports
  await page.click('a[href="/reports"]');
  await page.waitForURL('**/reports', { timeout: 10000 });
  
  console.log('📍 Step 6: Reports page loaded');
  await page.screenshot({ path: 'test-results/05-reports-page.png' });
  
  console.log('✅ NextAuth Admin Visual Test COMPLETED!');
  console.log('📸 Screenshots saved in test-results/');
});
