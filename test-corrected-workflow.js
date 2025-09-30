const { chromium } = require('playwright');

/**
 * CORRECTED WORKFLOW TEST - Proper Field Targeting
 * Fixed to target the correct input IDs and validate all required fields
 */

(async () => {
  console.log('🔧 CORRECTED WORKFLOW TEST');
  console.log('==========================');
  console.log('Testing with proper field targeting');
  console.log('==========================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let taskApiCalls = 0;
  let timeEntryApiCalls = 0;
  let apiRequestBodies = [];

  // Monitor API calls
  page.on('response', async response => {
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      taskApiCalls++;
      const status = response.status();
      console.log(`🔧 TASK API CALLED: Status ${status} (Call #${taskApiCalls})`);

      try {
        const request = response.request();
        const requestBody = await request.postData();
        if (requestBody) {
          apiRequestBodies.push({ type: 'task', body: requestBody, status });
          console.log(`📋 Task API body: ${requestBody}`);
        }
      } catch (e) {
        console.log('⚠️ Could not capture task request body');
      }

      if (status === 200 || status === 201) {
        console.log('✅ Task created successfully!');
      } else {
        try {
          const error = await response.json();
          console.log(`❌ Task API failed: ${JSON.stringify(error)}`);
        } catch (e) {
          console.log(`❌ Task API failed: Status ${status}`);
        }
      }
    }

    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      timeEntryApiCalls++;
      const status = response.status();
      console.log(`⏰ TIME ENTRY API CALLED: Status ${status} (Call #${timeEntryApiCalls})`);

      try {
        const request = response.request();
        const requestBody = await request.postData();
        if (requestBody) {
          apiRequestBodies.push({ type: 'timeEntry', body: requestBody, status });
          const parsedBody = JSON.parse(requestBody);
          console.log(`📅 Date in time entry: ${parsedBody.fecha || 'NOT FOUND'}`);
          console.log(`⏰ Hours in time entry: ${parsedBody.duracion ? (parsedBody.duracion / 3600) : 'NOT FOUND'}`);
        }
      } catch (e) {
        console.log('⚠️ Could not capture time entry request body');
      }

      if (status === 200 || status === 201) {
        console.log('✅ Time entry created successfully!');
      } else {
        try {
          const error = await response.json();
          console.log(`❌ Time entry API failed: ${JSON.stringify(error)}`);
        } catch (e) {
          console.log(`❌ Time entry API failed: Status ${status}`);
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

    // Open hours registration modal
    console.log('📋 STEP 2: Open Hours Registration Modal');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForSelector('[data-testid="hours-registration-modal"]');

    // Select new task workflow
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(1000);
    console.log('✅ Selected "Nueva Tarea" workflow');

    // Fill task form with CORRECT field IDs
    console.log('\n📝 STEP 3: Fill Task Form (Correct Fields)');

    // Client selection
    console.log('Selecting client...');
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Client selected');

    // Project selection
    console.log('Selecting project...');
    await page.waitForTimeout(2000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1500);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Project selected');

    // Task name - CORRECT ID
    const taskName = `CORRECTED-TEST-${Date.now()}`;
    console.log(`Filling task name: ${taskName}`);
    await page.waitForTimeout(1000);
    await page.fill('#task-name', taskName);  // ✅ CORRECT ID
    console.log('✅ Task name filled');

    // Task description - CORRECT ID
    await page.fill('#task-description', 'Corrected workflow test with proper field targeting');
    console.log('✅ Task description filled');

    // Estimated hours - CORRECT ID
    await page.fill('#estimated-hours', '5');  // ✅ CORRECT ID
    console.log('✅ Estimated hours filled');

    // Verify button state before clicking
    const button = page.locator('button:has-text("Crear y Continuar")');
    const isButtonEnabled = await button.isEnabled();
    console.log(`\n🔍 Button enabled: ${isButtonEnabled}`);

    if (!isButtonEnabled) {
      console.log('❌ BUTTON IS DISABLED - Checking field values...');

      const taskNameValue = await page.inputValue('#task-name');
      const estimatedHoursValue = await page.inputValue('#estimated-hours');

      console.log(`Task name value: "${taskNameValue}"`);
      console.log(`Estimated hours value: "${estimatedHoursValue}"`);
      console.log('Check: selectedProject should be set from dropdown selection');
    }

    // Click "Crear y Continuar"
    console.log('\n🚀 STEP 4: Click "Crear y Continuar"');
    await page.click('button:has-text("Crear y Continuar")');
    await page.waitForTimeout(2000);
    console.log('✅ Advanced to hours form');

    // Fill hours form
    console.log('\n⏰ STEP 5: Fill Hours Form');

    // Set date
    const testDate = new Date().toISOString().split('T')[0];
    await page.fill('input[type="date"]', testDate);
    console.log(`✅ Date set: ${testDate}`);

    // Set hours
    await page.fill('input[type="number"]', '3.5');
    console.log('✅ Hours set: 3.5');

    // Select activity type
    const activityButton = page.locator('.grid button').first();
    await activityButton.click();
    console.log('✅ Activity type selected');

    // Add description
    const descTextarea = page.locator('textarea').first();
    await descTextarea.fill(`Corrected workflow test - ${new Date().toLocaleString()}`);
    console.log('✅ Description added');

    // Submit final form
    console.log('\n🎯 STEP 6: Submit Final Form');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForTimeout(4000); // Wait for both API calls

  } catch (error) {
    console.error(`❌ Test Error: ${error.message}`);
  } finally {
    // Results analysis
    console.log('\n🎯 CORRECTED WORKFLOW RESULTS');
    console.log('=============================');
    console.log(`🔧 Task API Calls: ${taskApiCalls}`);
    console.log(`⏰ Time Entry API Calls: ${timeEntryApiCalls}`);

    console.log('\n📊 EXPECTED vs ACTUAL:');
    console.log(`Expected: 1 Task + 1 Time Entry`);
    console.log(`Actual: ${taskApiCalls} Task + ${timeEntryApiCalls} Time Entry`);

    if (apiRequestBodies.length > 0) {
      console.log('\n📋 API REQUEST DETAILS:');
      apiRequestBodies.forEach((req, index) => {
        console.log(`${index + 1}. ${req.type.toUpperCase()} API (Status ${req.status}):`);
        try {
          const parsed = JSON.parse(req.body);
          if (req.type === 'task') {
            console.log(`   Task: ${parsed.nombre || 'Unknown'}`);
            console.log(`   Hours: ${parsed.horas_estimadas || 'Unknown'}`);
          } else if (req.type === 'timeEntry') {
            console.log(`   Date: ${parsed.fecha || 'Unknown'}`);
            console.log(`   Hours: ${parsed.duracion ? (parsed.duracion / 3600) : 'Unknown'}`);
          }
        } catch (e) {
          console.log(`   Raw: ${req.body.substring(0, 100)}...`);
        }
      });
    }

    const success = taskApiCalls === 1 && timeEntryApiCalls === 1;
    console.log(`\n🏆 STATUS: ${success ? '✅ SUCCESS - Both APIs called correctly!' : '❌ FAILED - Missing API calls'}`);

    if (success) {
      console.log('🎉 WORKFLOW WORKING: Task creation + Time entry with date!');
    }

    console.log('=============================\n');

    await page.screenshot({ path: 'corrected-workflow-test.png', fullPage: true });
    console.log('📸 Screenshot: corrected-workflow-test.png');

    await page.waitForTimeout(3000);
    await browser.close();
  }
})();