const { chromium } = require('playwright');

async function visualLoginTest() {
  console.log('🚀 Starting visual login test...');

  // Launch browser with head (visible)
  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000 // Slow down actions so you can see them
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  console.log('🌐 Navigating to login page...');
  await page.goto('http://localhost:3000/login');

  console.log('📝 Filling in admin credentials...');
  await page.fill('input[name="email"]', 'admin@gux.tech');
  await page.fill('input[name="password"]', 'Test123!');

  console.log('🔑 Submitting login form...');
  await page.click('button[type="submit"]');

  console.log('⏳ Waiting for redirect to dashboard...');
  try {
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Successfully logged in and redirected to dashboard!');

    // Wait a bit so you can see the dashboard
    await page.waitForTimeout(5000);

    console.log('🎯 Login test completed successfully!');
  } catch (error) {
    console.log('❌ Dashboard redirect failed:', error.message);

    // Check current URL
    console.log('🔍 Current URL:', page.url());

    // Wait so you can see what happened
    await page.waitForTimeout(5000);
  }

  await browser.close();
}

visualLoginTest().catch(console.error);