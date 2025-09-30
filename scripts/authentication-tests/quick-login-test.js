const { chromium } = require('playwright');

async function quickLoginTest() {
  console.log('🚀 Quick login test with fixed form...');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000,
    args: ['--start-maximized']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  try {
    console.log('🌐 Opening login page...');
    await page.goto('http://localhost:3000/login');

    // Wait for form to load
    await page.waitForSelector('input[name="email"]', { timeout: 10000 });
    await page.waitForSelector('input[name="password"]', { timeout: 10000 });

    console.log('✅ Form elements loaded successfully!');

    // Fill credentials
    console.log('📧 Filling email: admin@gux.tech');
    await page.fill('input[name="email"]', 'admin@gux.tech');

    console.log('🔒 Filling password: Test123!');
    await page.fill('input[name="password"]', 'Test123!');

    console.log('🚀 Submitting form...');
    await page.click('button[type="submit"]');

    // Wait for either dashboard or error
    try {
      await Promise.race([
        page.waitForURL('**/dashboard', { timeout: 8000 }),
        page.waitForSelector('.text-red-500', { timeout: 8000 })
      ]);

      const currentUrl = page.url();

      if (currentUrl.includes('/dashboard')) {
        console.log('🎉 SUCCESS! Login worked and reached dashboard');

        // Wait for dashboard content
        await page.waitForTimeout(2000);

        const title = await page.title();
        console.log(`📊 Page title: ${title}`);

        // Take screenshot
        await page.screenshot({ path: 'login-success.png', fullPage: true });
        console.log('📸 Success screenshot saved');

      } else {
        console.log('❌ Login failed, still on login page');

        const errors = await page.$$eval('.text-red-500',
          elements => elements.map(el => el.textContent)
        ).catch(() => ['No error messages found']);

        console.log('Error messages:', errors);
        await page.screenshot({ path: 'login-error.png' });
      }

    } catch (timeout) {
      console.log('⏰ Timeout - checking current state...');
      console.log(`URL: ${page.url()}`);
      await page.screenshot({ path: 'login-timeout.png' });
    }

  } catch (error) {
    console.error('💥 Test error:', error.message);
    await page.screenshot({ path: 'test-failed.png' });
  }

  console.log('🕐 Keeping browser open for 15 seconds...');
  await page.waitForTimeout(15000);

  await browser.close();
  console.log('✅ Test completed');
}

quickLoginTest().catch(console.error);