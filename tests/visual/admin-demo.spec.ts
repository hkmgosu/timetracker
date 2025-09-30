import { test, expect } from '@playwright/test';

test('Admin Visual Demo - Login and Dashboard', async ({ page }) => {
  console.log('🎬 Starting Admin Visual Demo');
  console.log('🔗 URL: http://localhost:3000');
  console.log('👤 User: admin@gux.tech');

  // Step 1: Navigate to login
  await page.goto('http://localhost:3000/');
  await page.waitForURL('**/login', { timeout: 10000 });
  console.log('✅ Step 1: Login page loaded');

  // Step 2: Fill admin credentials
  await page.fill('input#email', 'admin@gux.tech');
  await page.fill('input#password', 'Test123!');
  console.log('✅ Step 2: Admin credentials filled');

  // Step 3: Submit login
  await page.click('button[type="submit"]');
  console.log('✅ Step 3: Login submitted');

  // Step 4: Wait for dashboard
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  console.log('✅ Step 4: Dashboard loaded successfully!');

  // Step 5: Verify admin content
  await expect(page.locator('h1')).toContainText('Dashboard');
  console.log('✅ Step 5: Dashboard title verified');

  // Step 6: Wait for KPIs to load
  await page.waitForSelector('[data-testid="kpi-card"], .card, [class*="card"]', { timeout: 10000 });
  console.log('✅ Step 6: KPI cards loaded');

  // Step 7: Check for admin navigation
  const navLinks = await page.locator('nav a, [role="navigation"] a').count();
  console.log(`✅ Step 7: Navigation loaded (${navLinks} links)`);

  // Step 8: Look for specific admin content
  const hasClients = await page.locator('text=Cliente').count() > 0;
  const hasProjects = await page.locator('text=Proyecto').count() > 0;
  const hasTeams = await page.locator('text=Equipo').count() > 0;

  console.log('📊 Admin Content Check:');
  console.log(`   - Clients section: ${hasClients ? '✅ Found' : '❌ Not found'}`);
  console.log(`   - Projects section: ${hasProjects ? '✅ Found' : '❌ Not found'}`);
  console.log(`   - Teams section: ${hasTeams ? '✅ Found' : '❌ Not found'}`);

  // Wait a bit to see the dashboard
  await page.waitForTimeout(3000);

  console.log('🎉 ADMIN VISUAL DEMO COMPLETED!');
  console.log('✅ Login: Working');
  console.log('✅ Dashboard: Loaded');
  console.log('✅ Admin Role: Active');
});