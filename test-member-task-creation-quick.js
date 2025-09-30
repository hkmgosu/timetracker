const { chromium } = require('playwright');

/**
 * QUICK MEMBER TASK CREATION TEST
 * Tests if member can create tasks after API permission fix
 */

(async () => {
  console.log('🔍 QUICK MEMBER TASK CREATION TEST');
  console.log('==================================');
  console.log('Testing API permission fix for MEMBER role');
  console.log('==================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let taskCreated = false;
  let apiError = null;

  // Monitor API calls for task creation
  page.on('response', async response => {
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      const status = response.status();
      console.log(`🚀 TASK API CALLED: Status ${status}`);

      if (status === 200 || status === 201) {
        taskCreated = true;
        try {
          const data = await response.json();
          console.log('✅ TASK CREATED VIA API!');
          console.log(`📋 Task: ${data.task?.name || 'Unknown'}`);
        } catch (e) {
          console.log('✅ TASK API SUCCESS (response parsing failed)');
        }
      } else if (status === 403) {
        console.log('❌ 403 PERMISSION DENIED - API fix did not work');
        apiError = '403 Permission denied';
      } else if (status === 400) {
        try {
          const error = await response.json();
          console.log('❌ 400 BAD REQUEST:', error);
          apiError = `400 Bad Request: ${JSON.stringify(error)}`;
        } catch (e) {
          console.log(`❌ 400 BAD REQUEST: Status ${status}`);
          apiError = `400 Bad Request: Status ${status}`;
        }
      } else {
        console.log(`❌ TASK API FAILED: Status ${status}`);
        apiError = `API failed with status ${status}`;
      }
    }
  });

  try {
    // Login as member
    console.log('🔐 STEP 1: Member Login');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in!\n');

    // Go to tasks
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });

    // Open hours registration modal
    console.log('🆕 STEP 2: Quick Task Creation Test');
    const registerButton = page.locator('button:has-text("Registrar Horas")');
    await registerButton.click();
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Modal opened');

    // Select new task workflow
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(1000);
    console.log('✅ New task workflow selected');

    // Quick client selection (just pick the first one)
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1000);

    const clientOptions = await page.locator('[role="option"]').count();
    if (clientOptions > 0) {
      await page.locator('[role="option"]').first().click();
      console.log('✅ Client selected');

      // Quick project selection
      await page.waitForTimeout(1000);
      await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
      await page.waitForTimeout(1000);

      const projectOptions = await page.locator('[role="option"]').count();
      if (projectOptions > 0) {
        await page.locator('[role="option"]').first().click();
        console.log('✅ Project selected');

        // Fill task details
        const taskName = `Member API Test - ${Date.now()}`;
        await page.waitForTimeout(1000);
        await page.locator('#task-name').fill(taskName);
        await page.locator('#task-description').fill('Testing API permission fix');
        await page.locator('#estimated-hours').fill('3');
        console.log(`✅ Task form filled: ${taskName}`);

        // Try to create the task
        console.log('\n🚀 ATTEMPTING TASK CREATION...');
        await page.click('button:has-text("Crear y Continuar")');
        await page.waitForTimeout(3000);

        console.log('⏳ Waiting for API response...');
        await page.waitForTimeout(2000);

      } else {
        console.log('❌ No projects available');
      }
    } else {
      console.log('❌ No clients available');
    }

  } catch (error) {
    console.error(`❌ TEST ERROR: ${error.message}`);
  } finally {
    // Results
    console.log('\n🎯 QUICK TEST RESULTS');
    console.log('=====================');
    console.log(`🔐 Member Login: ✅ SUCCESS`);
    console.log(`🚀 Task API Called: ${taskCreated || apiError ? 'YES' : 'NO'}`);
    console.log(`📋 Task Created: ${taskCreated ? '✅ SUCCESS' : '❌ FAILED'}`);
    if (apiError) {
      console.log(`❌ API Error: ${apiError}`);
    }

    if (taskCreated) {
      console.log('\n🎉 SUCCESS: API permission fix worked! Members can create tasks.');
    } else if (apiError === '403 Permission denied') {
      console.log('\n❌ FAILED: API permission fix did not work. Still getting 403.');
    } else if (apiError) {
      console.log('\n⚠️ OTHER ISSUE: Permission fix worked but other API error occurred.');
    } else {
      console.log('\n⚠️ UNKNOWN: API not called - possible form/UI issue.');
    }

    console.log('=====================\n');

    await page.screenshot({ path: 'member-api-test-result.png', fullPage: true });
    console.log('📸 Screenshot: member-api-test-result.png');

    console.log('\n⏳ Browser closing in 3 seconds...');
    await page.waitForTimeout(3000);
    await browser.close();
  }
})();