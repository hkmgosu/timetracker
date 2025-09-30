const { chromium } = require('playwright');

async function debugLoginIssue() {
  console.log('🔍 Starting login debugging session...');

  const browser = await chromium.launch({
    headless: false, // Browser visible for debugging
    slowMo: 2000,    // 2 seconds between actions
    args: ['--start-maximized', '--disable-web-security', '--disable-features=VizDisplayCompositor']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    ignoreHTTPSErrors: true // Ignore SSL errors for debugging
  });

  const page = await context.newPage();

  // Enable console logging
  page.on('console', msg => {
    console.log(`🖥️  CONSOLE: ${msg.type()}: ${msg.text()}`);
  });

  // Monitor network errors
  page.on('requestfailed', request => {
    console.log(`🚨 NETWORK ERROR: ${request.url()} - ${request.failure().errorText}`);
  });

  // Monitor all responses
  page.on('response', async response => {
    const url = response.url();
    const status = response.status();

    if (url.includes('/login') || url.includes('/auth/') || url.includes('/dashboard')) {
      console.log(`📡 ${response.request().method()} ${url} - ${status}`);

      if (url.includes('/api/auth/callback/credentials')) {
        console.log('🔑 Authentication attempt detected');
        if (status === 307 || status === 302) {
          console.log('   ✅ Authentication successful (redirect)');
        } else if (status === 401) {
          console.log('   ❌ Authentication failed (401)');
          try {
            const body = await response.text();
            console.log('   Response:', body);
          } catch (e) {
            console.log('   Could not read response body');
          }
        }
      }
    }
  });

  try {
    console.log('🌐 Opening login page...');
    await page.goto('http://localhost:3000/login', {
      waitUntil: 'networkidle',
      timeout: 30000
    });

    console.log('⏳ Waiting for page to stabilize...');
    await page.waitForTimeout(3000);

    // Check if login form is present
    console.log('🔍 Checking for login form elements...');
    const emailInput = await page.$('input[name="email"]');
    const passwordInput = await page.$('input[name="password"]');
    const submitButton = await page.$('button[type="submit"]');

    console.log(`📧 Email input found: ${emailInput ? 'YES' : 'NO'}`);
    console.log(`🔒 Password input found: ${passwordInput ? 'YES' : 'NO'}`);
    console.log(`🚀 Submit button found: ${submitButton ? 'YES' : 'NO'}`);

    if (!emailInput || !passwordInput || !submitButton) {
      console.log('❌ Login form elements missing, taking screenshot...');
      await page.screenshot({ path: 'login-form-missing.png', fullPage: true });
      console.log('📸 Screenshot saved: login-form-missing.png');

      // Get page content for debugging
      const content = await page.content();
      console.log('📄 Page title:', await page.title());
      console.log('📄 Current URL:', page.url());

      // Check for any error messages
      const errorMessages = await page.$$eval('*', elements => {
        return Array.from(elements)
          .filter(el => el.textContent && (
            el.textContent.includes('error') ||
            el.textContent.includes('Error') ||
            el.textContent.includes('failed') ||
            el.textContent.includes('Failed')
          ))
          .map(el => el.textContent.trim())
          .slice(0, 5);
      });

      if (errorMessages.length > 0) {
        console.log('🚨 Found error messages:');
        errorMessages.forEach((msg, i) => console.log(`   ${i + 1}. ${msg}`));
      }

      console.log('🕐 Keeping browser open for manual inspection (60 seconds)...');
      await page.waitForTimeout(60000);
      return;
    }

    console.log('✅ All form elements found, proceeding with login test...');

    // Fill credentials slowly for visibility
    console.log('📧 Filling email: admin@gux.tech');
    await emailInput.fill('admin@gux.tech');
    await page.waitForTimeout(1000);

    console.log('🔒 Filling password: Test123!');
    await passwordInput.fill('Test123!');
    await page.waitForTimeout(1000);

    console.log('🚀 Clicking submit button...');
    await submitButton.click();

    console.log('⏳ Waiting for authentication response...');

    // Wait for either success (dashboard) or error
    try {
      await Promise.race([
        page.waitForURL('**/dashboard', { timeout: 10000 }),
        page.waitForSelector('.text-red-500, [role="alert"]', { timeout: 10000 })
      ]);

      const currentUrl = page.url();
      console.log(`📍 Current URL after submit: ${currentUrl}`);

      if (currentUrl.includes('/dashboard')) {
        console.log('🎉 SUCCESS: Reached dashboard!');

        // Wait for dashboard to load
        await page.waitForTimeout(3000);

        // Check dashboard content
        const title = await page.title();
        const h1Text = await page.$eval('h1', el => el.textContent).catch(() => 'No H1 found');

        console.log(`📊 Dashboard title: ${title}`);
        console.log(`📊 Main heading: ${h1Text}`);

        // Take success screenshot
        await page.screenshot({ path: 'dashboard-success.png', fullPage: true });
        console.log('📸 Success screenshot saved: dashboard-success.png');

      } else {
        console.log('❌ FAILED: Still on login page or error occurred');

        // Check for error messages
        const errors = await page.$$eval('.text-red-500, [role="alert"]',
          elements => elements.map(el => el.textContent)
        ).catch(() => []);

        if (errors.length > 0) {
          console.log('🚨 Error messages found:');
          errors.forEach((error, i) => console.log(`   ${i + 1}. ${error}`));
        }

        // Take failure screenshot
        await page.screenshot({ path: 'login-failed.png', fullPage: true });
        console.log('📸 Failure screenshot saved: login-failed.png');
      }

    } catch (timeoutError) {
      console.log('⏰ Timeout waiting for response');
      console.log(`📍 Final URL: ${page.url()}`);

      await page.screenshot({ path: 'login-timeout.png', fullPage: true });
      console.log('📸 Timeout screenshot saved: login-timeout.png');
    }

  } catch (error) {
    console.error('💥 Test failed:', error.message);
    await page.screenshot({ path: 'test-error.png', fullPage: true });
    console.log('📸 Error screenshot saved: test-error.png');
  }

  console.log('');
  console.log('🕐 Keeping browser open for manual inspection (30 seconds)...');
  console.log('   You can manually inspect the current state');
  await page.waitForTimeout(30000);

  await browser.close();
  console.log('✅ Debug session completed');
}

debugLoginIssue().catch(console.error);