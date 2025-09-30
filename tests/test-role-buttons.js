const { chromium } = require('playwright');

async function testRoleButtons() {
  console.log('🚀 Testing Role-Based Button Visibility...\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  try {
    // Test accounts
    const accounts = [
      { email: 'admin@gux.tech', password: 'Test123!', role: 'ADMIN', expectedCreate: true, expectedRegister: false },
      { email: 'leader@gux.tech', password: 'Test123!', role: 'LEADER', expectedCreate: false, expectedRegister: true },
      { email: 'member@gux.tech', password: 'Test123!', role: 'MEMBER', expectedCreate: false, expectedRegister: true }
    ];

    for (const account of accounts) {
      console.log(`=== TESTING ${account.role} ROLE ===`);

      console.log(`🔐 Logging in as ${account.email}...`);
      await page.goto('http://localhost:3000/login');
      await page.waitForSelector('input[type="email"]');

      await page.fill('input[type="email"]', account.email);
      await page.fill('input[type="password"]', account.password);
      await page.click('button[type="submit"]');

      try {
        await page.waitForURL('**/dashboard', { timeout: 15000 });
        console.log('✅ Logged in successfully');

        console.log('📋 Navigating to Tasks page...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForSelector('h1');

        // Wait for session to load
        await page.waitForTimeout(5000);

        // Check button visibility
        const createButton = await page.locator('button:has-text("Crear Tarea")').isVisible().catch(() => false);
        const registerButton = await page.locator('button:has-text("Registrar Horas")').isVisible().catch(() => false);

        console.log(`🎯 "Crear Tarea" button: ${createButton ? 'VISIBLE' : 'HIDDEN'} (expected: ${account.expectedCreate ? 'VISIBLE' : 'HIDDEN'})`);
        console.log(`🎯 "Registrar Horas" button: ${registerButton ? 'VISIBLE' : 'HIDDEN'} (expected: ${account.expectedRegister ? 'VISIBLE' : 'HIDDEN'})`);

        const createCorrect = createButton === account.expectedCreate;
        const registerCorrect = registerButton === account.expectedRegister;

        console.log(`${account.role} Result: ${createCorrect && registerCorrect ? '✅ PASS' : '❌ FAIL'}\n`);

        // Logout
        await page.goto('http://localhost:3000/api/auth/signout');
        await page.waitForTimeout(2000);

      } catch (error) {
        console.log(`❌ Login failed for ${account.role}: ${error.message}\n`);
      }
    }

    console.log('✨ Test completed!');
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
  }
}

testRoleButtons().catch(console.error);