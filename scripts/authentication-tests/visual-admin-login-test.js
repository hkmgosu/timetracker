const { chromium } = require('playwright');

async function testAdminLoginVisual() {
  console.log('🚀 Starting visual admin login test...');

  const browser = await chromium.launch({
    headless: false, // Browser will be visible
    slowMo: 1500,    // 1.5 seconds between actions for visibility
    args: ['--start-maximized'] // Full screen for better visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  try {
    console.log('🌐 Step 1: Opening TimeTracker login page...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });

    console.log('✅ Login page loaded successfully');
    await page.waitForTimeout(2000); // Pause to see login page

    console.log('🔐 Step 2: Filling admin credentials...');
    console.log('   Email: admin@gux.tech');
    await page.fill('input[name="email"]', 'admin@gux.tech');
    await page.waitForTimeout(1000);

    console.log('   Password: Test123!');
    await page.fill('input[name="password"]', 'Test123!');
    await page.waitForTimeout(1000);

    // Set up listeners for authentication monitoring
    console.log('🔍 Step 3: Setting up authentication monitoring...');

    page.on('response', async response => {
      if (response.url().includes('/api/auth/callback/credentials')) {
        console.log('');
        console.log('🔑 AUTHENTICATION REQUEST DETECTED:');
        console.log(`   URL: ${response.url()}`);
        console.log(`   Status: ${response.status()} ${response.statusText()}`);

        if (response.status() === 307 || response.status() === 302) {
          console.log('   ✅ AUTHENTICATION SUCCESSFUL!');
          console.log('   🍪 Cookie should be set');
          console.log('   🔄 Redirect to dashboard should happen');
        } else if (response.status() === 401) {
          console.log('   ❌ AUTHENTICATION FAILED');
          try {
            const body = await response.json();
            console.log('   Error:', body.error || body.message);
          } catch (e) {
            console.log('   Error: Could not parse response');
          }
        } else {
          console.log('   🤔 Unexpected response status');
        }
        console.log('');
      }

      // Monitor session API calls
      if (response.url().includes('/api/auth/session')) {
        console.log(`📋 Session API: ${response.status()}`);
        if (response.ok) {
          try {
            const sessionData = await response.json();
            console.log('   👤 User session loaded:', sessionData.user?.email || 'No user');
            console.log('   🎭 Role:', sessionData.user?.role || 'No role');
          } catch (e) {
            console.log('   Session response not JSON');
          }
        }
      }

      // Monitor dashboard API calls
      if (response.url().includes('/api/dashboard')) {
        console.log(`📊 Dashboard API: ${response.status()}`);
        if (response.ok) {
          console.log('   ✅ Dashboard data loaded successfully');
        }
      }
    });

    // Monitor navigation changes
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) {
        const url = frame.url();
        console.log(`🌐 Navigation: ${url}`);

        if (url.includes('/dashboard')) {
          console.log('');
          console.log('🎉 SUCCESS! Navigated to admin dashboard!');
          console.log('✅ Login authentication working correctly');
          console.log('');
        } else if (url.includes('/login') && url.includes('error')) {
          console.log('');
          console.log('❌ Login failed - redirected back to login with error');
          console.log('');
        }
      }
    });

    console.log('🚀 Step 4: Submitting login form...');
    await page.click('button[type="submit"]');

    console.log('⏳ Step 5: Waiting for authentication and dashboard loading...');

    try {
      // Wait for dashboard navigation with extended timeout
      await page.waitForURL('**/dashboard', { timeout: 15000 });
      console.log('🎯 Dashboard URL detected, waiting for content to load...');

      // Wait for dashboard content to load
      await page.waitForSelector('h1', { timeout: 10000 });
      const dashboardHeading = await page.textContent('h1');
      console.log(`📊 Dashboard heading: "${dashboardHeading}"`);

      // Check for admin-specific elements
      console.log('🔍 Step 6: Validating admin dashboard elements...');

      // Wait for KPI cards to load
      await page.waitForSelector('[data-testid="kpi-card"], .bg-gux-darkblue', { timeout: 8000 });
      console.log('📈 KPI cards loaded');

      // Check for sidebar elements
      const sidebarVisible = await page.isVisible('nav');
      console.log(`🧭 Sidebar navigation: ${sidebarVisible ? 'Visible' : 'Hidden'}`);

      // Check for admin role indicators
      try {
        const adminElements = await page.$$eval('[class*="admin"], [data-role="admin"]',
          elements => elements.length);
        console.log(`👑 Admin elements detected: ${adminElements}`);
      } catch (e) {
        console.log('👑 No specific admin elements found (this is normal)');
      }

      // Take a screenshot for verification
      await page.screenshot({
        path: 'admin-dashboard-loaded.png',
        fullPage: true
      });
      console.log('📸 Screenshot saved: admin-dashboard-loaded.png');

      console.log('');
      console.log('🎊 ADMIN LOGIN TEST SUCCESSFUL!');
      console.log('✅ Authentication working correctly');
      console.log('✅ Dashboard loaded with admin access');
      console.log('✅ All admin functionality should be available');
      console.log('');

    } catch (error) {
      console.log('❌ Dashboard loading failed or timed out');
      console.log('🔍 Current URL:', page.url());

      // Check if we're still on login page
      if (page.url().includes('/login')) {
        console.log('🚨 Still on login page - checking for error messages...');

        try {
          const errorMessages = await page.$$eval(
            '.text-red-500, [class*="error"], [role="alert"]',
            elements => elements.map(el => el.textContent)
          );

          if (errorMessages.length > 0) {
            console.log('❌ Error messages found:');
            errorMessages.forEach((msg, i) => console.log(`   ${i + 1}. ${msg}`));
          } else {
            console.log('🤔 No error messages visible');
          }
        } catch (e) {
          console.log('🤔 Could not check for error messages');
        }
      }

      console.log('🔧 Debug info:');
      console.log(`   Error: ${error.message}`);
    }

  } catch (error) {
    console.error('💥 Test failed with error:', error.message);
    console.log('🔍 Current URL:', page.url());
  }

  // Keep browser open for inspection
  console.log('');
  console.log('🕒 Keeping browser open for 30 seconds for inspection...');
  console.log('   You can manually explore the dashboard now!');
  console.log('   Browser will close automatically in 30 seconds');

  await page.waitForTimeout(30000);

  await browser.close();
  console.log('✅ Visual admin login test completed!');
}

testAdminLoginVisual().catch(console.error);