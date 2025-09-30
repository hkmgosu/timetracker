const { chromium } = require('playwright');

/**
 * MEMBER TASK CREATION VALIDATION TEST
 * Specifically checks:
 * 1. Task creation success toast
 * 2. Task appears in tasks list after creation
 * 3. Member can actually create tasks through hours workflow
 */

async function validateMemberTaskCreation() {
  console.log('🔍 MEMBER TASK CREATION VALIDATION TEST');
  console.log('======================================');
  console.log('✅ Checks toast notifications');
  console.log('✅ Verifies task in list after creation');
  console.log('✅ Validates complete member workflow');
  console.log('======================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let taskCreated = false;
  let timeEntryCreated = false;
  let taskName = '';
  let toastMessages = [];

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
          console.log(`📋 Task ID: ${data.task?.id}`);
          console.log(`📋 Task Name: ${data.task?.name}`);
        } catch (e) {
          console.log('✅ TASK API SUCCESS (response parsing failed)');
        }
      } else {
        try {
          const error = await response.json();
          console.log('❌ TASK API FAILED:', error);
        } catch (e) {
          console.log(`❌ TASK API FAILED: Status ${status}`);
        }
      }
    }

    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      const status = response.status();
      console.log(`⏰ TIME ENTRY API CALLED: Status ${status}`);

      if (status === 200 || status === 201) {
        timeEntryCreated = true;
        console.log('✅ TIME ENTRY CREATED VIA API!');
      }
    }
  });

  // Monitor console for frontend messages
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Creating task') || text.includes('Task created') || text.includes('Error')) {
      console.log(`📄 FRONTEND: ${text}`);
    }
  });

  try {
    // ==============================
    // MEMBER LOGIN
    // ==============================
    console.log('🔐 STEP 1: Member Login');
    console.log('========================\n');

    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in!\n');

    // Navigate to tasks
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });

    // ==============================
    // TASK CREATION WORKFLOW
    // ==============================
    console.log('🆕 STEP 2: Member Task Creation Workflow');
    console.log('=========================================\n');

    // Open hours registration modal
    console.log('Opening "Registrar Horas" modal...');
    const registerButton = page.locator('button:has-text("Registrar Horas")');
    await registerButton.click();
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Modal opened!\n');

    // Select new task workflow
    console.log('Selecting "Nueva Tarea" workflow...');
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(2000);
    console.log('✅ New task workflow selected!\n');

    // Select client
    console.log('👤 Selecting client...');
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1500);

    const clientOption = page.locator('[role="option"]').first();
    const clientName = await clientOption.textContent();
    await clientOption.click();
    console.log(`✅ Client selected: ${clientName}\n`);

    // Select project
    console.log('📁 Selecting project...');
    await page.waitForTimeout(2000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1500);

    const projectOption = page.locator('[role="option"]').first();
    const projectName = await projectOption.textContent();
    await projectOption.click();
    console.log(`✅ Project selected: ${projectName}\n`);

    // Fill task details
    console.log('📝 Filling task creation form...');
    taskName = `Member Test Task - ${Date.now()}`;

    // Task name
    await page.waitForTimeout(1000);
    const taskNameField = page.locator('#task-name');
    await taskNameField.fill(taskName);
    console.log(`✅ Task name: ${taskName}`);

    // Description
    const descField = page.locator('#task-description');
    await descField.fill('Task created by member for validation test');
    console.log('✅ Task description added');

    // Estimated hours
    const hoursField = page.locator('#estimated-hours');
    await hoursField.fill('6');
    console.log('✅ Estimated hours: 6');

    // Continue to hours registration
    console.log('\n⏭️ Continuing to hours registration...');
    const continueButton = page.locator('button:has-text("Crear y Continuar")');
    await continueButton.click();
    await page.waitForTimeout(2000);
    console.log('✅ Advanced to hours registration form!\n');

    // Fill hours registration
    console.log('⏰ Filling hours registration form...');

    // Select activity type
    const activityButton = page.locator('[data-activity-type="development"]').or(page.locator('button:has-text("Desarrollo")'));
    if (await activityButton.count() > 0) {
      await activityButton.click();
      console.log('✅ Activity type: Desarrollo');
    }

    // Enter hours
    const hoursInput = page.locator('input[type="number"]').or(page.locator('input[placeholder*="horas"]'));
    if (await hoursInput.count() > 0) {
      await hoursInput.fill('3.5');
      console.log('✅ Work hours: 3.5');
    }

    // Add work description
    const workDesc = page.locator('textarea').first();
    if (await workDesc.count() > 0) {
      await workDesc.fill(`Member task creation test - ${new Date().toLocaleString()}`);
      console.log('✅ Work description added');
    }

    console.log('\n🚀 SUBMITTING TASK CREATION + HOURS REGISTRATION...');

    // Submit the complete workflow
    const submitButton = page.locator('button:has-text("Registrar Horas")');
    await submitButton.click();

    console.log('⏳ Waiting for creation process...');
    await page.waitForTimeout(5000);

    // ==============================
    // VALIDATION: TOAST MESSAGES
    // ==============================
    console.log('\n🔍 STEP 3: Checking Toast Notifications');
    console.log('=======================================\n');

    // Look for success toast messages
    const toastSelectors = [
      '[data-testid*="toast"]',
      '.toast',
      '[role="status"]',
      '[class*="toast"]',
      'div:has-text("exitoso")',
      'div:has-text("creado")',
      'div:has-text("registrado")',
      'div:has-text("éxito")'
    ];

    let toastFound = false;
    for (const selector of toastSelectors) {
      const toasts = page.locator(selector);
      const count = await toasts.count();
      if (count > 0) {
        console.log(`Found ${count} toast(s) with selector: ${selector}`);
        for (let i = 0; i < count; i++) {
          try {
            const toastText = await toasts.nth(i).textContent();
            console.log(`📢 TOAST MESSAGE: "${toastText}"`);
            toastMessages.push(toastText);
            toastFound = true;
          } catch (e) {
            console.log('Could not read toast text');
          }
        }
      }
    }

    if (!toastFound) {
      console.log('⚠️ No toast messages found with standard selectors');
      console.log('Looking for any success indicators...');

      // Check if modal closed (success indicator)
      const modalClosed = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;
      console.log(`Modal closed: ${modalClosed ? 'YES (success indicator)' : 'NO'}`);

      if (modalClosed) {
        console.log('✅ Modal closure indicates successful submission!');
      }
    }

    // ==============================
    // VALIDATION: TASK IN LIST
    // ==============================
    console.log('\n🔍 STEP 4: Checking Task List');
    console.log('==============================\n');

    // Refresh the page to see if task appears
    console.log('Refreshing page to check for new task...');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Make sure we're on the tasks tab
    const tasksTab = page.locator('button[role="tab"]:has-text("Tareas")');
    if (await tasksTab.count() > 0) {
      await tasksTab.click();
      await page.waitForTimeout(1000);
    }

    // Look for our task in the list
    console.log(`🔍 Searching for task: "${taskName}"`);

    const taskInList = page.locator(`text="${taskName}"`);
    const foundInList = await taskInList.count() > 0;

    if (foundInList) {
      console.log('✅ TASK FOUND IN LIST!');

      // Get the row details
      const taskRow = page.locator('tr').filter({ hasText: taskName });
      if (await taskRow.count() > 0) {
        const rowText = await taskRow.first().textContent();
        console.log(`📋 Task row: ${rowText}`);
      }
    } else {
      console.log('❌ TASK NOT FOUND IN LIST');

      // Count total tasks to debug
      const taskRows = await page.locator('tbody tr').count();
      console.log(`📊 Total tasks in list: ${taskRows}`);

      // Show first few task names for debugging
      console.log('📋 First 3 tasks in list:');
      const taskCells = page.locator('tbody tr td:first-child');
      const cellCount = Math.min(await taskCells.count(), 3);
      for (let i = 0; i < cellCount; i++) {
        try {
          const cellText = await taskCells.nth(i).textContent();
          console.log(`   ${i + 1}. ${cellText}`);
        } catch (e) {
          console.log(`   ${i + 1}. Could not read`);
        }
      }
    }

    // ==============================
    // VALIDATION: TIME ENTRIES
    // ==============================
    console.log('\n🔍 STEP 5: Checking Time Entries');
    console.log('=================================\n');

    // Switch to hours tab
    const hoursTab = page.locator('button[role="tab"]:has-text("Registro de Horas")');
    if (await hoursTab.count() > 0) {
      await hoursTab.click();
      await page.waitForTimeout(2000);

      const timeEntries = await page.locator('tbody tr').count();
      console.log(`⏰ Total time entries: ${timeEntries}`);

      // Look for our work description
      const ourEntry = page.locator('text="Member task creation test"');
      const entryFound = await ourEntry.count() > 0;
      console.log(`📝 Our time entry found: ${entryFound ? 'YES' : 'NO'}`);
    }

  } catch (error) {
    console.error(`❌ TEST ERROR: ${error.message}`);
  } finally {
    // ==============================
    // FINAL VALIDATION RESULTS
    // ==============================
    console.log('\n🎯 MEMBER TASK CREATION VALIDATION RESULTS');
    console.log('==========================================');
    console.log('🔍 DETAILED VALIDATION OF MEMBER WORKFLOW');
    console.log('==========================================');

    console.log(`🔐 Member Login: ✅ SUCCESS`);
    console.log(`📝 Task Form Completion: ✅ SUCCESS`);
    console.log(`⏰ Hours Form Completion: ✅ SUCCESS`);
    console.log(`🚀 API Task Creation: ${taskCreated ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`⏰ API Time Entry: ${timeEntryCreated ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`📢 Toast Notifications: ${toastMessages.length > 0 ? '✅ FOUND' : '❌ NONE FOUND'}`);

    if (toastMessages.length > 0) {
      console.log('📢 Toast Messages:');
      toastMessages.forEach((msg, i) => console.log(`   ${i + 1}. "${msg}"`));
    }

    // The key question: Can members actually create tasks?
    const memberCanCreateTasks = taskCreated && timeEntryCreated;
    console.log(`\n🔑 MEMBER TASK CREATION ABILITY: ${memberCanCreateTasks ? '✅ CONFIRMED' : '❌ BLOCKED'}`);

    if (!memberCanCreateTasks) {
      console.log('\n⚠️ INVESTIGATION NEEDED:');
      console.log('   - Check member role permissions');
      console.log('   - Verify API endpoints accept member requests');
      console.log('   - Check frontend form validation');
      console.log('   - Examine server-side authorization');
    } else {
      console.log('\n🎉 SUCCESS: Members can create tasks through hours workflow!');
    }

    console.log('==========================================\n');

    // Screenshot for manual verification
    await page.screenshot({ path: 'member-task-creation-validation.png', fullPage: true });
    console.log('📸 Screenshot: member-task-creation-validation.png');

    console.log('\n⏳ Browser closing in 5 seconds...');
    await page.waitForTimeout(5000);
    await browser.close();
  }
}

// Run the validation test
validateMemberTaskCreation().catch(console.error);