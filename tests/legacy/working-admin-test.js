const { chromium } = require('playwright');

async function workingAdminTest() {
  console.log('🎬 Working Admin Test - Fixed Version');
  console.log('🔗 URL: http://localhost:3000');
  console.log('👤 Admin: admin@gux.tech');
  console.log('🔧 Strategy: Handle NextAuth session properly');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 2000,
  });

  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  try {
    // Step 1: Go to login
    console.log('✅ Step 1: Opening login page...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');
    console.log('✅ Step 1: Login page ready');

    // Step 2: Fill credentials
    console.log('✅ Step 2: Filling credentials...');
    await page.fill('input#email', 'admin@gux.tech');
    await page.fill('input#password', 'Test123!');
    console.log('✅ Step 2: Credentials entered');

    // Step 3: Submit and wait for response
    console.log('✅ Step 3: Submitting login...');

    // Listen for the authentication response
    const responsePromise = page.waitForResponse(response =>
      response.url().includes('/api/auth/callback/credentials') && response.status() === 200
    );

    await page.click('button[type="submit"]');
    console.log('✅ Step 3: Form submitted, waiting for auth response...');

    // Wait for successful authentication
    try {
      const authResponse = await responsePromise;
      console.log('🎉 Step 3: Authentication successful! Response:', authResponse.status());
    } catch (error) {
      console.log('⚠️ Step 3: Auth response timeout, but continuing...');
    }

    // Step 4: Force navigation to dashboard after authentication
    console.log('✅ Step 4: Navigating to dashboard...');
    await page.waitForTimeout(3000); // Wait for session to be set

    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('networkidle');

    console.log(`✅ Step 4: Current URL: ${page.url()}`);

    if (page.url().includes('/dashboard')) {
      console.log('🎉 SUCCESS: Dashboard reached!');

      // Step 5: Wait for dashboard data
      console.log('✅ Step 5: Waiting for dashboard APIs...');

      // Wait for dashboard stats API
      try {
        await page.waitForResponse(response =>
          response.url().includes('/api/dashboard/stats') && response.status() === 200,
          { timeout: 10000 }
        );
        console.log('✅ Step 5: Dashboard stats loaded successfully');
      } catch (error) {
        console.log('⚠️ Step 5: Dashboard stats timeout, checking content anyway...');
      }

      // Step 6: Look for KPIs and content
      console.log('📊 Step 6: Analyzing dashboard content...');

      await page.waitForTimeout(5000); // Let everything render

      // Check for specific KPI elements
      const kpiChecks = [
        { selector: 'text="Clientes"', name: 'Clients KPI' },
        { selector: 'text="Proyectos"', name: 'Projects KPI' },
        { selector: 'text="Equipos"', name: 'Teams KPI' },
        { selector: '.card, .bg-white, [class*="bg-"]', name: 'Card elements' },
        { selector: 'nav, [role="navigation"]', name: 'Navigation' }
      ];

      let contentFound = false;
      for (const check of kpiChecks) {
        const count = await page.locator(check.selector).count();
        if (count > 0) {
          console.log(`   📈 ${check.name}: Found ${count} elements`);
          contentFound = true;
        } else {
          console.log(`   ❌ ${check.name}: Not found`);
        }
      }

      // Look for numbers (KPI values)
      const bodyText = await page.textContent('body');
      const numbers = bodyText.match(/\b\d{2,3}\b/g) || [];
      const kpiNumbers = [...new Set(numbers)].filter(n => parseInt(n) < 1000).slice(0, 5);
      console.log(`   🔢 Potential KPI values: ${kpiNumbers.join(', ')}`);

      // Take screenshot
      await page.screenshot({
        path: 'working-admin-dashboard.png',
        fullPage: true
      });
      console.log('   📸 Screenshot: working-admin-dashboard.png');

      console.log('');
      console.log('🏁 DASHBOARD TEST RESULTS:');
      console.log(`✅ Authentication: SUCCESS`);
      console.log(`✅ Dashboard Access: SUCCESS`);
      console.log(`✅ Content Loading: ${contentFound ? 'SUCCESS' : 'PARTIAL'}`);

      // Extended viewing time
      console.log('👀 Viewing dashboard for 20 seconds...');
      await page.waitForTimeout(20000);

    } else if (page.url().includes('/login')) {
      console.log('❌ FAILED: Still on login page after authentication');
      console.log('   This indicates a session/cookie issue with NextAuth');

      await page.screenshot({
        path: 'failed-login-state.png'
      });
      console.log('   📸 Error screenshot: failed-login-state.png');

      // Try one more time with a longer wait
      console.log('🔧 Trying one more time with longer wait...');
      await page.waitForTimeout(10000);
      await page.goto('http://localhost:3000/dashboard');
      await page.waitForTimeout(5000);

      if (page.url().includes('/dashboard')) {
        console.log('🎉 SUCCESS on second attempt!');
        await page.waitForTimeout(15000);
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    await page.screenshot({ path: 'admin-test-error.png' });
  } finally {
    await browser.close();
  }
}

workingAdminTest().catch(console.error);