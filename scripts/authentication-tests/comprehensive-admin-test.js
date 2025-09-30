const { chromium } = require('playwright');

async function comprehensiveAdminTest() {
  console.log('🎯 Starting comprehensive admin dashboard test...');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1500, // Slower for better visibility
    args: ['--start-maximized', '--no-default-browser-check']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  // Monitor console logs from the page
  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();

    if (text.includes('[UserProvider]') || text.includes('Current role') || text.includes('Rendering')) {
      console.log(`🖥️  [PAGE] ${type.toUpperCase()}: ${text}`);
    }
  });

  // Monitor network requests
  let authSuccessful = false;
  let dashboardLoaded = false;
  let apiCallsWorking = false;

  page.on('response', async response => {
    const url = response.url();
    const status = response.status();

    if (url.includes('/api/auth/callback/credentials')) {
      console.log(`🔐 Authentication: ${status}`);
      if (status === 307) {
        authSuccessful = true;
        console.log('   ✅ Authentication successful');
      }
    }

    if (url.includes('/api/auth/session')) {
      console.log(`👤 Session API: ${status}`);
      if (status === 200) {
        try {
          const data = await response.json();
          if (data.user) {
            console.log(`   ✅ Session loaded - User: ${data.user.email}, Role: ${data.user.role}`);
          } else {
            console.log('   ❌ Session API returned null user');
          }
        } catch (e) {
          console.log('   ⚠️  Could not parse session response');
        }
      }
    }

    if (url.includes('/api/dashboard/stats') ||
        url.includes('/api/teams') ||
        url.includes('/api/projects') ||
        url.includes('/api/time-entries')) {
      console.log(`📊 API Call: ${url.split('/api/')[1]} - ${status}`);
      if (status === 200) {
        apiCallsWorking = true;
      }
    }

    if (url.includes('/dashboard') && !url.includes('/api/')) {
      console.log(`🏠 Dashboard: ${status}`);
      if (status === 200) {
        dashboardLoaded = true;
      }
    }
  });

  try {
    console.log('\n🌐 Step 1: Opening login page...');
    await page.goto('http://localhost:3000/login');

    // Wait for form elements
    await page.waitForSelector('input[name="email"]');
    await page.waitForSelector('input[name="password"]');
    console.log('✅ Login form loaded');

    console.log('\n🔐 Step 2: Entering admin credentials...');
    await page.fill('input[name="email"]', 'admin@gux.tech');
    await page.fill('input[name="password"]', 'Test123!');

    console.log('\n🚀 Step 3: Submitting login form...');
    await page.click('button[type="submit"]');

    // Wait for either dashboard or error
    await Promise.race([
      page.waitForURL('**/dashboard', { timeout: 10000 }),
      page.waitForSelector('.text-red-500', { timeout: 10000 })
    ]);

    if (page.url().includes('/dashboard')) {
      console.log('\n🎉 SUCCESS: Redirected to dashboard!');

      console.log('\n📊 Step 4: Waiting for dashboard content...');

      // Wait for dashboard elements to load
      await page.waitForTimeout(3000);

      // Check for admin dashboard elements
      try {
        const h1Text = await page.textContent('h1');
        console.log(`   📋 Main heading: "${h1Text}"`);

        // Check for KPI cards or admin elements
        const cards = await page.$$('.bg-gux-darkblue, [data-testid*="card"]');
        console.log(`   📈 Dashboard cards found: ${cards.length}`);

        // Check for admin-specific navigation
        const navLinks = await page.$$eval('nav a', links =>
          links.map(link => link.textContent.trim()).filter(text => text)
        );
        console.log(`   🧭 Navigation items: ${navLinks.join(', ')}`);

        // Check current role from page content
        await page.waitForTimeout(2000);

        // Look for role indicators in the console logs that were already captured
        console.log('\n🔍 Step 5: Role and Dashboard Type Analysis...');

        // Take screenshot for visual confirmation
        await page.screenshot({
          path: 'admin-dashboard-complete.png',
          fullPage: true
        });
        console.log('📸 Dashboard screenshot saved: admin-dashboard-complete.png');

        console.log('\n📋 Test Results Summary:');
        console.log(`   🔐 Authentication: ${authSuccessful ? '✅ Working' : '❌ Failed'}`);
        console.log(`   🏠 Dashboard Loading: ${dashboardLoaded ? '✅ Working' : '❌ Failed'}`);
        console.log(`   📊 API Calls: ${apiCallsWorking ? '✅ Working' : '❌ Failed'}`);

        if (authSuccessful && dashboardLoaded && apiCallsWorking) {
          console.log('\n🎊 COMPLETE SUCCESS: All systems working!');
          console.log('   ✅ Login form functional');
          console.log('   ✅ Authentication successful');
          console.log('   ✅ Dashboard loads properly');
          console.log('   ✅ API calls working');
          console.log('   ✅ Admin workflow complete');
        } else {
          console.log('\n⚠️  PARTIAL SUCCESS: Some issues detected');
        }

      } catch (contentError) {
        console.log('⚠️  Could not analyze dashboard content:', contentError.message);
      }

    } else {
      console.log('\n❌ FAILED: Still on login page');

      // Check for error messages
      const errorElements = await page.$$('.text-red-500, [role="alert"]');
      if (errorElements.length > 0) {
        const errorTexts = await Promise.all(
          errorElements.map(el => el.textContent())
        );
        console.log('❌ Error messages:');
        errorTexts.forEach((text, i) => console.log(`   ${i + 1}. ${text}`));
      }

      await page.screenshot({ path: 'login-failed.png' });
    }

  } catch (error) {
    console.error('\n💥 Test failed:', error.message);
    await page.screenshot({ path: 'test-error.png' });
  }

  console.log('\n🕐 Keeping browser open for 20 seconds for inspection...');
  console.log('   You can manually explore the dashboard and verify everything works!');
  await page.waitForTimeout(20000);

  await browser.close();
  console.log('\n✅ Comprehensive admin test completed!');
}

comprehensiveAdminTest().catch(console.error);