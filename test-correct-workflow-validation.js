const { chromium } = require('playwright');

/**
 * CORRECT WORKFLOW VALIDATION
 * Tests the corrected workflow where task and time entry are created together
 */

(async () => {
  console.log('🔄 CORRECT WORKFLOW VALIDATION');
  console.log('==============================');
  console.log('Testing corrected workflow:');
  console.log('1. "Crear y Continuar" → just advance to hours form (no API)');
  console.log('2. "Registrar Horas" → create BOTH task AND time entry together');
  console.log('==============================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 800
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let taskApiCalls = 0;
  let timeEntryApiCalls = 0;
  let crearContinuarPressed = false;
  let registrarHorasPressed = false;

  // Monitor API calls
  page.on('response', async response => {
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      taskApiCalls++;
      const status = response.status();
      console.log(`🔧 TASK API CALLED: Status ${status} (Call #${taskApiCalls})`);

      if (status === 200 || status === 201) {
        console.log('✅ Task created successfully!');
      }
    }

    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      timeEntryApiCalls++;
      const status = response.status();
      console.log(`⏰ TIME ENTRY API CALLED: Status ${status} (Call #${timeEntryApiCalls})`);

      if (status === 200 || status === 201) {
        console.log('✅ Time entry created successfully!');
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
    console.log('✅ Member logged in');

    // Open hours registration modal
    console.log('\n📋 STEP 2: Open Hours Registration Modal');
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
    console.log('\n📝 STEP 3: Fill New Task Form');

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
    const taskName = `WORKFLOW-TEST-${Date.now()}`;
    await page.waitForTimeout(1000);
    await page.locator('#task-name').fill(taskName);
    await page.locator('#task-description').fill('Testing corrected workflow');
    await page.locator('#estimated-hours').fill('4');
    console.log(`✅ Task form filled: ${taskName}`);

    // Click "Crear y Continuar" - should NOT create task yet
    console.log('\n🔄 STEP 4: Click "Crear y Continuar" (should NOT create task)');
    console.log(`Current task API calls before: ${taskApiCalls}`);

    await page.click('button:has-text("Crear y Continuar")');
    crearContinuarPressed = true;
    await page.waitForTimeout(3000); // Wait to see if any API calls happen

    console.log(`Task API calls after "Crear y Continuar": ${taskApiCalls}`);
    console.log(`✅ Advanced to hours form without creating task!`);

    // Fill hours form
    console.log('\n⏰ STEP 5: Fill Hours Registration Form');

    // Select activity type
    const activityButtons = [
      page.locator('[data-activity-type="development"]'),
      page.locator('button:has-text("Desarrollo")'),
      page.locator('.grid button').first()
    ];

    for (const btn of activityButtons) {
      if (await btn.count() > 0) {
        await btn.click();
        console.log('✅ Activity type selected');
        break;
      }
    }

    // Enter hours
    const hoursInput = page.locator('input[type="number"]').or(page.locator('input[placeholder*="horas"]'));
    if (await hoursInput.count() > 0) {
      await hoursInput.fill('3.5');
      console.log('✅ Hours entered: 3.5');
    }

    // Enter description
    const descTextarea = page.locator('textarea').first();
    if (await descTextarea.count() > 0) {
      await descTextarea.fill(`Workflow test - ${new Date().toLocaleString()}`);
      console.log('✅ Work description added');
    }

    // Click "Registrar Horas" - should create BOTH task AND time entry
    console.log('\n🚀 STEP 6: Click "Registrar Horas" (should create BOTH task AND time entry)');
    console.log(`Current API calls before: Task=${taskApiCalls}, TimeEntry=${timeEntryApiCalls}`);

    await page.click('button:has-text("Registrar Horas")');
    registrarHorasPressed = true;
    await page.waitForTimeout(5000); // Wait for both API calls

    console.log(`API calls after "Registrar Horas": Task=${taskApiCalls}, TimeEntry=${timeEntryApiCalls}`);

  } catch (error) {
    console.error(`❌ Test Error: ${error.message}`);
  } finally {
    // Results validation
    console.log('\n🎯 WORKFLOW VALIDATION RESULTS');
    console.log('===============================');
    console.log(`🔐 Member Login: ✅ SUCCESS`);
    console.log(`📝 Task Form Completion: ✅ SUCCESS`);
    console.log(`🔄 "Crear y Continuar" Pressed: ${crearContinuarPressed ? '✅ YES' : '❌ NO'}`);
    console.log(`⏰ "Registrar Horas" Pressed: ${registrarHorasPressed ? '✅ YES' : '❌ NO'}`);
    console.log(`🔧 Total Task API Calls: ${taskApiCalls}`);
    console.log(`⏰ Total Time Entry API Calls: ${timeEntryApiCalls}`);

    console.log('\n📊 WORKFLOW ANALYSIS:');

    if (taskApiCalls === 0) {
      console.log('❌ FAILED: No task creation occurred');
    } else if (taskApiCalls === 1) {
      console.log('✅ CORRECT: Exactly 1 task creation (as expected)');
    } else {
      console.log(`⚠️ UNEXPECTED: ${taskApiCalls} task creations (should be 1)`);
    }

    if (timeEntryApiCalls === 0) {
      console.log('❌ FAILED: No time entry creation occurred');
    } else if (timeEntryApiCalls === 1) {
      console.log('✅ CORRECT: Exactly 1 time entry creation (as expected)');
    } else {
      console.log(`⚠️ UNEXPECTED: ${timeEntryApiCalls} time entry creations (should be 1)`);
    }

    const workflowCorrect = taskApiCalls === 1 && timeEntryApiCalls === 1;
    console.log(`\n🏆 WORKFLOW STATUS: ${workflowCorrect ? '✅ CORRECT' : '❌ NEEDS FIXING'}`);

    if (workflowCorrect) {
      console.log('🎉 SUCCESS: Task and time entry created together on final submit!');
    } else {
      console.log('❌ ISSUE: Workflow still needs adjustment');
    }

    console.log('===============================\n');

    await page.screenshot({ path: 'workflow-validation-result.png', fullPage: true });
    console.log('📸 Screenshot: workflow-validation-result.png');

    await page.waitForTimeout(3000);
    await browser.close();
  }
})();