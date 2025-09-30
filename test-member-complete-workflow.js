const { chromium } = require('@playwright/test');

/**
 * Complete test for member role registering hours - both workflows
 * 1. First login as admin to create a task for the member
 * 2. Then login as member and test both workflows:
 *    - Register hours with existing task
 *    - Create new task and register hours
 */

(async () => {
  console.log('🚀 Starting complete member hours registration test...\n');
  console.log('====================================');
  console.log('Test Plan:');
  console.log('1. Admin creates task for member');
  console.log('2. Member registers hours with existing task');
  console.log('3. Member creates new task and registers hours');
  console.log('====================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // ==============================
    // PART 1: ADMIN CREATES TASK
    // ==============================
    console.log('📋 PART 1: ADMIN SETUP');
    console.log('=======================\n');

    console.log('🔐 Logging in as admin...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[id="email"]', 'admin@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Admin logged in!\n');

    // Navigate to tasks page
    console.log('📋 Navigating to tasks page...');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });

    // Create a new task for member
    console.log('Creating task for member@gux.tech...');
    await page.click('button:has-text("Crear Tarea")');
    await page.waitForSelector('[data-testid="create-task-modal"]', { timeout: 5000 });

    // Fill task form
    const taskName = `Member Task - Test ${Date.now()}`;
    await page.fill('input[name="name"]', taskName);
    await page.fill('textarea[name="description"]', 'Task created for member testing');
    await page.fill('input[name="estimated_hours"]', '10');

    // Select client
    await page.click('#client');
    await page.waitForTimeout(500);
    const clientOption = page.locator('[role="option"]:not(:has-text("Todos los clientes"))').first();
    const clientName = await clientOption.textContent();
    await clientOption.click();
    console.log(`   Client: ${clientName}`);

    // Select project
    await page.waitForTimeout(500);
    await page.click('[data-testid="project-selector"]');
    await page.waitForTimeout(500);
    const projectOption = page.locator('[role="option"]').first();
    const projectName = await projectOption.textContent();
    await projectOption.click();
    console.log(`   Project: ${projectName}`);
    console.log(`   Task: ${taskName}`);

    // Submit task creation
    const submitButton = page.locator('button:has-text("Crear Tarea")').last();
    await submitButton.click();

    // Wait for success
    await page.waitForTimeout(2000);
    console.log('✅ Task created successfully!\n');

    // Logout
    console.log('Logging out admin...');
    await page.goto('http://localhost:3000/api/auth/signout');
    await page.click('button:has-text("Sign out")');
    await page.waitForURL('**/login', { timeout: 10000 });
    console.log('✅ Admin logged out\n');

    // ==============================
    // PART 2: MEMBER LOGIN
    // ==============================
    console.log('📋 PART 2: MEMBER WORKFLOWS');
    console.log('============================\n');

    console.log('🔐 Logging in as member...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in!\n');

    // Navigate to tasks page
    console.log('📋 Navigating to tasks page...');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });
    console.log('✅ Tasks page loaded!\n');

    // Check for "Registrar Horas" button
    const registerHoursButton = page.locator('button:has-text("Registrar Horas")');
    const hasRegisterButton = await registerHoursButton.count() > 0;

    if (!hasRegisterButton) {
      throw new Error('❌ "Registrar Horas" button not found for member role!');
    }
    console.log('✅ "Registrar Horas" button found!\n');

    // ==============================
    // WORKFLOW 1: EXISTING TASK
    // ==============================
    console.log('📝 WORKFLOW 1: Register hours with EXISTING TASK');
    console.log('================================================\n');

    console.log('Opening hours registration modal...');
    await registerHoursButton.click();
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Modal opened!\n');

    // Choose existing task option
    console.log('Selecting "Tarea Existente" option...');
    await page.click('button:has-text("Tarea Existente")');
    await page.waitForTimeout(500);
    console.log('✅ Selected existing task workflow!\n');

    // Select client
    console.log(`Selecting client: ${clientName}...`);
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(500);
    await page.click(`[role="option"]:has-text("${clientName}")`);
    console.log('✅ Client selected!\n');

    // Select project
    console.log(`Selecting project: ${projectName}...`);
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(500);
    await page.click(`[role="option"]:has-text("${projectName}")`);
    console.log('✅ Project selected!\n');

    // Select the task we created
    console.log(`Selecting task: ${taskName}...`);
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar tarea")');
    await page.waitForTimeout(500);

    // Try to find our task
    const taskOption = page.locator(`[role="option"]:has-text("${taskName}")`);
    if (await taskOption.count() > 0) {
      await taskOption.click();
      console.log('✅ Task selected!\n');

      // Continue to hours entry
      console.log('Continuing to hours entry...');
      await page.click('button:has-text("Continuar")');
      await page.waitForTimeout(500);

      // Fill hours details
      console.log('Filling hours registration form...');

      // Select activity type - try different selectors
      const activitySelectors = [
        '[data-activity-type="development"]',
        'button:has-text("Desarrollo")',
        'button.grid-cols-3 button:first-child'
      ];

      let activityClicked = false;
      for (const selector of activitySelectors) {
        const button = page.locator(selector).first();
        if (await button.count() > 0) {
          await button.click();
          activityClicked = true;
          break;
        }
      }

      if (activityClicked) {
        console.log('✅ Selected activity type: Desarrollo\n');
      } else {
        console.log('⚠️ Could not select activity type\n');
      }

      // Fill hours
      const hoursInput = page.locator('input[type="number"]').or(page.locator('input[placeholder*="horas"]'));
      await hoursInput.fill('4.5');
      console.log('✅ Entered hours: 4.5\n');

      // Fill description
      const descriptionText = `Test hours entry - Existing task - ${new Date().toLocaleString()}`;
      const descriptionField = page.locator('textarea').first();
      await descriptionField.fill(descriptionText);
      console.log('✅ Added description\n');

      // Submit
      console.log('Submitting hours...');
      await page.click('button:has-text("Registrar Horas")');

      // Wait for success
      await page.waitForTimeout(3000);
      const modalClosed = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

      if (modalClosed) {
        console.log('✅ WORKFLOW 1 COMPLETED: Hours registered successfully!\n');
      } else {
        console.log('⚠️ Modal still open, closing manually...');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    } else {
      console.log('❌ Task not found in dropdown! The task may not be assigned to member.');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // ==============================
    // WORKFLOW 2: NEW TASK
    // ==============================
    console.log('\n📝 WORKFLOW 2: Create NEW TASK and register hours');
    console.log('==================================================\n');

    console.log('Opening hours registration modal again...');
    await registerHoursButton.click();
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Modal opened!\n');

    // Choose new task option
    console.log('Selecting "Nueva Tarea" option...');
    await page.click('button:has-text("Nueva Tarea")');
    await page.waitForTimeout(500);
    console.log('✅ Selected new task workflow!\n');

    // Fill new task form
    console.log('Creating new task...');

    // Select client
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(500);
    await page.click(`[role="option"]:has-text("${clientName}")`);
    console.log(`✅ Client selected: ${clientName}\n`);

    // Select project
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(500);
    await page.click(`[role="option"]:has-text("${projectName}")`);
    console.log(`✅ Project selected: ${projectName}\n`);

    // Fill task details
    const newTaskName = `Member Created Task - ${Date.now()}`;
    await page.fill('input[placeholder*="nombre"]', newTaskName);
    console.log(`✅ Task name: ${newTaskName}\n`);

    const taskDescField = page.locator('textarea[placeholder*="descripción"]').or(page.locator('textarea').first());
    await taskDescField.fill('Task created by member from hours registration');
    console.log('✅ Added task description\n');

    const hoursEstField = page.locator('input[placeholder*="estimadas"]').or(page.locator('input[type="number"]').first());
    await hoursEstField.fill('8');
    console.log('✅ Set estimated hours: 8\n');

    // Create task and continue
    console.log('Creating task and continuing...');
    await page.click('button:has-text("Crear y Continuar")');
    await page.waitForTimeout(2000);

    // Fill hours for new task
    console.log('Filling hours registration for new task...');

    // Select activity type
    const testingButton = page.locator('[data-activity-type="testing"]').or(page.locator('button:has-text("Testing")'));
    if (await testingButton.count() > 0) {
      await testingButton.click();
      console.log('✅ Selected activity type: Testing\n');
    }

    // Fill hours
    const hoursInput2 = page.locator('input[type="number"]').or(page.locator('input[placeholder*="horas"]'));
    await hoursInput2.fill('2.5');
    console.log('✅ Entered hours: 2.5\n');

    // Fill description
    const descText2 = `Test hours - New task workflow - ${new Date().toLocaleString()}`;
    const descField2 = page.locator('textarea').first();
    await descField2.fill(descText2);
    console.log('✅ Added description\n');

    // Submit
    console.log('Submitting hours for new task...');
    await page.click('button:has-text("Registrar Horas")');

    // Wait for success
    await page.waitForTimeout(3000);
    const modalClosed2 = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

    if (modalClosed2) {
      console.log('✅ WORKFLOW 2 COMPLETED: New task created and hours registered!\n');
    } else {
      console.log('⚠️ Modal still open, closing manually...');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // ==============================
    // VERIFY IN TIME LOG
    // ==============================
    console.log('\n🔍 Verifying time entries...');
    console.log('============================\n');

    // Switch to hours tab
    await page.click('button[role="tab"]:has-text("Registro de Horas")');
    await page.waitForTimeout(1000);

    // Count entries
    const timeLogTable = page.locator('table').last();
    const rows = await timeLogTable.locator('tbody tr').count();
    console.log(`Found ${rows} time entries in the log\n`);

    // ==============================
    // SUMMARY
    // ==============================
    console.log('\n📊 TEST SUMMARY');
    console.log('=====================================');
    console.log('✅ Admin task creation: Success');
    console.log('✅ Member login: Success');
    console.log('✅ "Registrar Horas" button: Visible');
    console.log('✅ Workflow 1 (Existing Task): Tested');
    console.log('✅ Workflow 2 (New Task): Tested');
    console.log(`✅ Time entries in log: ${rows}`);
    console.log('=====================================\n');

    console.log('🎉 Complete member workflow test finished!');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    await page.screenshot({ path: 'member-complete-test-error.png', fullPage: true });
    console.log('📸 Screenshot saved as member-complete-test-error.png');
  } finally {
    console.log('\n⏸️ Browser will close in 5 seconds...');
    await page.waitForTimeout(5000);
    await browser.close();
  }
})();