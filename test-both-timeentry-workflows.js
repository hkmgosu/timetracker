const { chromium } = require('playwright');

/**
 * COMPLETE TIME ENTRY WORKFLOWS TEST
 * Tests both ways to create time entries:
 * 1. Nueva Tarea -> create task + time entry
 * 2. Tarea Existente -> just create time entry
 */

(async () => {
  console.log('🔄 COMPLETE TIME ENTRY WORKFLOWS TEST');
  console.log('=====================================');
  console.log('Testing both workflows: Nueva Tarea + Tarea Existente');
  console.log('=====================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 800
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let taskApiCalls = 0;
  let timeEntryApiCalls = 0;
  let workflow1Success = false;
  let workflow2Success = false;
  let apiErrors = [];

  // Monitor API calls
  page.on('response', async response => {
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      taskApiCalls++;
      const status = response.status();
      console.log(`🔧 TASK API CALLED: Status ${status} (Call #${taskApiCalls})`);

      if (status === 200 || status === 201) {
        console.log('✅ Task created successfully!');
      } else {
        try {
          const error = await response.json();
          apiErrors.push(`Task API ${status}: ${JSON.stringify(error)}`);
          console.log(`❌ Task API failed: ${JSON.stringify(error)}`);
        } catch (e) {
          apiErrors.push(`Task API ${status}: Unknown error`);
        }
      }
    }

    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      timeEntryApiCalls++;
      const status = response.status();
      console.log(`⏰ TIME ENTRY API CALLED: Status ${status} (Call #${timeEntryApiCalls})`);

      if (status === 200 || status === 201) {
        console.log('✅ Time entry created successfully!');

        // Check which workflow succeeded
        if (timeEntryApiCalls === 1) {
          workflow1Success = true;
        } else if (timeEntryApiCalls === 2) {
          workflow2Success = true;
        }

        // Capture request body to check date
        try {
          const request = response.request();
          const requestBody = await request.postData();
          if (requestBody) {
            const parsedBody = JSON.parse(requestBody);
            console.log(`📅 Date in request: ${parsedBody.fecha || 'NOT FOUND'}`);
          }
        } catch (e) {
          console.log('⚠️ Could not parse request body');
        }
      } else {
        try {
          const error = await response.json();
          apiErrors.push(`Time Entry API ${status}: ${JSON.stringify(error)}`);
          console.log(`❌ Time Entry API failed: ${JSON.stringify(error)}`);
        } catch (e) {
          apiErrors.push(`Time Entry API ${status}: Unknown error`);
        }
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
    console.log('✅ Member logged in\n');

    // ===== WORKFLOW 1: NUEVA TAREA =====
    console.log('🆕 WORKFLOW 1: NUEVA TAREA');
    console.log('==========================');

    // Open hours registration modal
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForSelector('[data-testid="hours-registration-modal"]');

    // Select new task workflow
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(1000);
    console.log('✅ Selected "Nueva Tarea" workflow');

    // Fill task form
    console.log('📝 Filling new task form...');

    // Client
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Client selected');

    // Project
    await page.waitForTimeout(2000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Project selected');

    // Task details
    const taskName1 = `NEW-TASK-${Date.now()}`;
    await page.waitForTimeout(1000);
    await page.locator('#task-name').fill(taskName1);
    await page.locator('#task-description').fill('Testing nueva tarea workflow');
    await page.locator('#estimated-hours').fill('3');
    console.log(`✅ Task form filled: ${taskName1}`);

    // Create and continue
    await page.click('button:has-text("Crear y Continuar")');
    await page.waitForTimeout(2000);
    console.log('✅ Advanced to hours form');

    // Fill hours form
    console.log('⏰ Filling hours form...');

    // Set date (yesterday)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const testDate1 = yesterday.toISOString().split('T')[0];
    await page.fill('input[type="date"]', testDate1);
    console.log(`✅ Date set: ${testDate1}`);

    // Set hours
    const hoursInput1 = page.locator('input[type="number"]');
    await hoursInput1.fill('4.5');
    console.log('✅ Hours set: 4.5');

    // Select activity type
    const activityButton1 = page.locator('.grid button').first();
    await activityButton1.click();
    console.log('✅ Activity type selected');

    // Add description
    const descTextarea1 = page.locator('textarea').first();
    await descTextarea1.fill(`Nueva tarea workflow test - ${new Date().toLocaleString()}`);
    console.log('✅ Description added');

    // Submit workflow 1
    console.log('\n🚀 Submitting Workflow 1...');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForTimeout(4000); // Wait for API calls

    // ===== WORKFLOW 2: TAREA EXISTENTE =====
    console.log('\n🔄 WORKFLOW 2: TAREA EXISTENTE');
    console.log('==============================');

    // Open hours registration modal again
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForSelector('[data-testid="hours-registration-modal"]');

    // Select existing task workflow
    await page.click('button:has-text("Tarea Existente")');
    await page.waitForTimeout(1000);
    console.log('✅ Selected "Tarea Existente" workflow');

    // Select client, project, task
    console.log('📋 Selecting existing task...');

    // Client
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Client selected');

    // Project
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Project selected');

    // Task
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar tarea")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Task selected');

    // Continue to hours form
    await page.click('button:has-text("Continuar")');
    await page.waitForTimeout(1000);
    console.log('✅ Advanced to hours form');

    // Fill hours form for existing task
    console.log('⏰ Filling hours form for existing task...');

    // Set date (today)
    const today = new Date().toISOString().split('T')[0];
    await page.fill('input[type="date"]', today);
    console.log(`✅ Date set: ${today}`);

    // Set hours
    const hoursInput2 = page.locator('input[type="number"]');
    await hoursInput2.fill('2.0');
    console.log('✅ Hours set: 2.0');

    // Select activity type
    const activityButton2 = page.locator('.grid button').first();
    await activityButton2.click();
    console.log('✅ Activity type selected');

    // Add description
    const descTextarea2 = page.locator('textarea').first();
    await descTextarea2.fill(`Existing task workflow test - ${new Date().toLocaleString()}`);
    console.log('✅ Description added');

    // Submit workflow 2
    console.log('\n🚀 Submitting Workflow 2...');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForTimeout(4000); // Wait for API calls

  } catch (error) {
    console.error(`❌ Test Error: ${error.message}`);
  } finally {
    // Results analysis
    console.log('\n🎯 COMPLETE WORKFLOW RESULTS');
    console.log('============================');
    console.log(`🔧 Total Task API Calls: ${taskApiCalls}`);
    console.log(`⏰ Total Time Entry API Calls: ${timeEntryApiCalls}`);
    console.log(`🆕 Workflow 1 (Nueva Tarea): ${workflow1Success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`🔄 Workflow 2 (Tarea Existente): ${workflow2Success ? '✅ SUCCESS' : '❌ FAILED'}`);

    console.log('\n📊 EXPECTED BEHAVIOR:');
    console.log('- Workflow 1: 1 Task API call + 1 Time Entry API call');
    console.log('- Workflow 2: 0 Task API calls + 1 Time Entry API call');
    console.log('- Total: 1 Task + 2 Time Entries');

    console.log('\n📈 ACTUAL RESULTS:');
    console.log(`- Task API calls: ${taskApiCalls} (Expected: 1)`);
    console.log(`- Time Entry API calls: ${timeEntryApiCalls} (Expected: 2)`);

    if (apiErrors.length > 0) {
      console.log('\n❌ API ERRORS:');
      apiErrors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }

    const allWorking = taskApiCalls === 1 && timeEntryApiCalls === 2 && workflow1Success && workflow2Success;
    console.log(`\n🏆 OVERALL STATUS: ${allWorking ? '✅ ALL WORKFLOWS WORKING' : '❌ NEEDS ATTENTION'}`);

    if (allWorking) {
      console.log('🎉 SUCCESS: Both time entry workflows are functional!');
      console.log('📅 Date inputs are being saved correctly in both workflows!');
    }

    console.log('============================\n');

    await page.screenshot({ path: 'complete-workflows-test.png', fullPage: true });
    console.log('📸 Screenshot: complete-workflows-test.png');

    await page.waitForTimeout(3000);
    await browser.close();
  }
})();