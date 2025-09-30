const { chromium } = require('playwright');

/**
 * SIMPLE MEMBER VALIDATION - Quick Test
 */

(async () => {
  console.log('🧪 SIMPLE MEMBER TASK CREATION VALIDATION');
  console.log('========================================');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let apiStatus = null;

  // Monitor API calls
  page.on('response', async response => {
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      apiStatus = response.status();
      console.log(`🚀 TASK API: Status ${apiStatus}`);

      if (apiStatus === 200 || apiStatus === 201) {
        console.log('✅ SUCCESS! Task created successfully');
      } else {
        try {
          const error = await response.json();
          console.log(`❌ FAILED (${apiStatus}):`, error);
        } catch (e) {
          console.log(`❌ FAILED: Status ${apiStatus}`);
        }
      }
    }
  });

  try {
    // Login
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');
    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in');

    // Go to tasks
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]');

    // Open modal
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForSelector('[data-testid="hours-registration-modal"]');

    // Select new task
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(2000);

    // Select client (first one)
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Client selected');

    // Select project (first one)
    await page.waitForTimeout(2000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Project selected');

    // Fill task form
    const taskName = `TEST-${Date.now()}`;
    await page.waitForTimeout(1000);
    await page.locator('#task-name').fill(taskName);
    await page.locator('#task-description').fill('Quick test');
    await page.locator('#estimated-hours').fill('3');
    console.log(`✅ Form filled: ${taskName}`);

    // Create task
    console.log('🚀 Creating task...');
    await page.click('button:has-text("Crear y Continuar")');

    // Wait for API response
    await page.waitForTimeout(4000);

  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
  } finally {
    console.log('\n📊 RESULT:');
    console.log(`API Status: ${apiStatus || 'Not called'}`);
    console.log(`Success: ${(apiStatus === 200 || apiStatus === 201) ? '✅ YES' : '❌ NO'}`);

    await page.screenshot({ path: 'simple-test-result.png', fullPage: true });
    console.log('📸 Screenshot saved');

    await page.waitForTimeout(3000);
    await browser.close();
  }
})();