const { chromium } = require('playwright');

async function sessionFixedDemo() {
  console.log('🎬 Session Fixed Demo - NextAuth + Playwright');
  console.log('🔗 URL: http://localhost:3000');
  console.log('👤 Admin: admin@gux.tech');
  console.log('🔧 Strategy: Proper NextAuth session handling');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1500,
  });

  // Create context with proper cookie handling
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    // Enable session storage and local storage
    storageState: undefined,
    // Accept all cookies
    acceptDownloads: true,
    ignoreHTTPSErrors: true
  });

  const page = await context.newPage();

  try {
    // Step 1: Go to login page
    console.log('✅ Step 1: Opening login page...');
    await page.goto('http://localhost:3000/login', {
      waitUntil: 'networkidle',
      timeout: 30000
    });
    console.log('✅ Step 1: Login page loaded');

    // Step 2: Fill credentials
    console.log('✅ Step 2: Filling credentials...');
    await page.fill('input#email', 'admin@gux.tech');
    await page.fill('input#password', 'Test123!');
    console.log('✅ Step 2: Credentials filled');

    // Step 3: Submit and handle NextAuth properly
    console.log('✅ Step 3: Submitting with NextAuth session handling...');

    // Listen for multiple auth-related responses
    const authPromise = page.waitForResponse(response =>
      response.url().includes('/api/auth/callback/credentials') && response.status() === 200,
      { timeout: 15000 }
    );

    const sessionPromise = page.waitForResponse(response =>
      response.url().includes('/api/auth/session'),
      { timeout: 10000 }
    );

    // Submit the form
    await page.click('button[type="submit"]');

    try {
      // Wait for auth callback
      const authResponse = await authPromise;
      console.log('🎉 Step 3: Authentication successful!', authResponse.status());

      // Wait a bit for session to be set
      await page.waitForTimeout(3000);

      // Check for session response
      try {
        const sessionResponse = await sessionPromise;
        console.log('✅ Step 3: Session response:', sessionResponse.status());
      } catch (sessionError) {
        console.log('⚠️ Step 3: Session response timeout');
      }

      // Step 4: Check if we're redirected or manually navigate
      console.log('✅ Step 4: Checking current location...');
      await page.waitForTimeout(2000);

      let currentUrl = page.url();
      console.log(`Current URL: ${currentUrl}`);

      if (!currentUrl.includes('/dashboard')) {
        console.log('🔧 Step 4: Manual dashboard navigation...');

        // Try to navigate to dashboard
        const dashboardResponse = await page.goto('http://localhost:3000/dashboard', {
          waitUntil: 'networkidle',
          timeout: 15000
        });

        console.log(`Dashboard response: ${dashboardResponse?.status()}`);
        currentUrl = page.url();
        console.log(`After navigation URL: ${currentUrl}`);
      }

      if (currentUrl.includes('/dashboard')) {
        console.log('🎉 SUCCESS: Dashboard reached!');

        // Step 5: Wait for dashboard data to load
        console.log('📊 Step 5: Loading dashboard data...');

        // Wait for dashboard stats API
        try {
          const statsResponse = await page.waitForResponse(response =>
            response.url().includes('/api/dashboard/stats') && response.status() === 200,
            { timeout: 15000 }
          );
          console.log('✅ Dashboard stats loaded:', statsResponse.status());
        } catch (statsError) {
          console.log('⚠️ Dashboard stats timeout');
        }

        // Wait additional time for UI to render
        await page.waitForTimeout(8000);

        // Step 6: Analyze KPIs and content
        console.log('🔍 Step 6: Analyzing admin dashboard...');

        // Look for specific admin content
        const adminChecks = {
          'Dashboard title': 'h1, h2, [data-testid*="title"]',
          'KPI cards': '.card, .bg-white, [class*="bg-card"]',
          'Navigation': 'nav, [role="navigation"]',
          'Clients section': 'text="Cliente"',
          'Projects section': 'text="Proyecto"',
          'Teams section': 'text="Equipo"'
        };

        console.log('   📋 Dashboard elements:');
        let elementsFound = 0;
        for (const [name, selector] of Object.entries(adminChecks)) {
          const count = await page.locator(selector).count();
          if (count > 0) {
            console.log(`      ✅ ${name}: ${count} found`);
            elementsFound++;
          } else {
            console.log(`      ❌ ${name}: not found`);
          }
        }

        // Look for KPI numbers
        console.log('   🔢 KPI analysis:');
        const bodyText = await page.textContent('body');

        // Look for common KPI patterns
        const clientNumbers = bodyText.match(/12[0-9]|13[0-9]/g) || [];
        const projectNumbers = bodyText.match(/18[0-9]|19[0-9]/g) || [];
        const teamNumbers = bodyText.match(/[3-9]\b/g) || [];

        console.log(`      Potential client KPI: ${clientNumbers.slice(0, 2).join(', ')}`);
        console.log(`      Potential project KPI: ${projectNumbers.slice(0, 2).join(', ')}`);
        console.log(`      Potential team KPI: ${teamNumbers.slice(0, 3).join(', ')}`);

        // Take success screenshot
        await page.screenshot({
          path: 'admin-dashboard-session-fixed.png',
          fullPage: true
        });
        console.log('   📸 Success screenshot: admin-dashboard-session-fixed.png');

        // Results summary
        console.log('');
        console.log('🏆 ADMIN DASHBOARD SESSION TEST RESULTS:');
        console.log('✅ Authentication: SUCCESS');
        console.log('✅ Session handling: SUCCESS');
        console.log('✅ Dashboard access: SUCCESS');
        console.log(`✅ UI elements: ${elementsFound}/6 found`);
        console.log('✅ Visual proof: CAPTURED');

        console.log('');
        console.log('👀 VIEWING ADMIN DASHBOARD: 25 seconds');
        console.log('🔍 OBSERVE: KPI cards, navigation, admin interface');
        await page.waitForTimeout(25000);

      } else if (currentUrl.includes('/login')) {
        console.log('❌ STILL ON LOGIN: Session/cookie issue persists');
        console.log('This confirms the NextAuth + Playwright session problem');

        // Take diagnostic screenshot
        await page.screenshot({
          path: 'session-issue-diagnosis.png'
        });
        console.log('📸 Diagnostic screenshot: session-issue-diagnosis.png');

        // Show browser for debugging
        await page.waitForTimeout(15000);
      } else {
        console.log(`❓ UNEXPECTED URL: ${currentUrl}`);
        await page.screenshot({ path: 'unexpected-state.png' });
        await page.waitForTimeout(10000);
      }

    } catch (authError) {
      console.log('❌ Authentication failed:', authError.message);
      await page.screenshot({ path: 'auth-error.png' });
      await page.waitForTimeout(10000);
    }

  } catch (error) {
    console.error('❌ Demo error:', error.message);
    await page.screenshot({ path: 'demo-error.png' });
    await page.waitForTimeout(5000);
  } finally {
    await browser.close();
    console.log('');
    console.log('🏁 Session diagnosis complete');
  }
}

sessionFixedDemo().catch(console.error);