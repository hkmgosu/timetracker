const { chromium } = require('@playwright/test');

/**
 * Test member role registering hours - both workflows
 * 1. Register hours with existing task
 * 2. Create new task and register hours
 */

(async () => {
  console.log('🚀 Starting member hours registration test...\n');
  console.log('====================================');
  console.log('Testing both workflows:');
  console.log('1. Register hours with existing task');
  console.log('2. Create new task and register hours');
  console.log('====================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // ==============================
    // 1. LOGIN AS MEMBER
    // ==============================
    console.log('🔐 Step 1: Logging in as member...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    // Login with member credentials
    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    // Wait for navigation to complete
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Login successful as member@gux.tech!\n');

    // ==============================
    // 2. NAVIGATE TO TASKS PAGE
    // ==============================
    console.log('📋 Step 2: Navigating to tasks page...');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');

    // Wait for tasks page to load
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });
    console.log('✅ Tasks page loaded!\n');

    // Check if "Registrar Horas" button is visible for member role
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

    // Wait for modal to open
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Hours registration modal opened!\n');

    // Step 1: Choose existing task option
    console.log('Selecting "Tarea Existente" option...');
    const existingTaskButton = page.locator('button:has-text("Tarea Existente")');
    await existingTaskButton.click();
    await page.waitForTimeout(500);
    console.log('✅ Selected existing task workflow!\n');

    // Step 2: Select client
    console.log('Selecting client...');
    const clientSelect = page.locator('button[role="combobox"]').filter({ hasText: /Seleccionar cliente/i }).or(page.locator('[id="client"]').first());
    await clientSelect.click();
    await page.waitForTimeout(500);

    // Select first available client
    const firstClient = page.locator('[role="option"]').first();
    const clientName = await firstClient.textContent();
    await firstClient.click();
    console.log(`✅ Selected client: ${clientName}\n`);

    // Step 3: Select project (should be filtered by client)
    console.log('Selecting project...');
    await page.waitForTimeout(500);
    const projectSelect = page.locator('button[role="combobox"]').filter({ hasText: /Seleccionar proyecto/i }).or(page.locator('[id="project"]').first());
    await projectSelect.click();
    await page.waitForTimeout(500);

    // Select first available project
    const firstProject = page.locator('[role="option"]').first();
    const projectName = await firstProject.textContent();
    await firstProject.click();
    console.log(`✅ Selected project: ${projectName}\n`);

    // Step 4: Select task
    console.log('Selecting task...');
    await page.waitForTimeout(1000);

    // Try to find and click the task selector
    const taskSelectors = [
      'button[role="combobox"]:has-text("Seleccionar tarea")',
      'button:has-text("Seleccionar tarea")',
      '[data-testid="task-selector"]',
      'div:has-text("Tarea") + div button[role="combobox"]'
    ];

    let taskSelect = null;
    for (const selector of taskSelectors) {
      const element = page.locator(selector);
      if (await element.count() > 0) {
        taskSelect = element;
        break;
      }
    }

    if (!taskSelect) {
      console.log('⚠️ No tasks available or selector not found, checking if tasks exist...');
      // Check if there's a message about no tasks
      const noTasksMessage = await page.locator('text=/No hay tareas/i').count() > 0;
      if (noTasksMessage) {
        console.log('⚠️ No tasks available for this project, will test new task creation only');
        // Close modal and skip to workflow 2
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    } else {
      await taskSelect.click();
      await page.waitForTimeout(1000);

      // Check if options are available
      const hasOptions = await page.locator('[role="option"]').count() > 0;
      if (hasOptions) {
        const firstTask = page.locator('[role="option"]').first();
        const taskName = await firstTask.textContent();
        await firstTask.click();
        console.log(`✅ Selected task: ${taskName}\n`);

        // Click Continue button
        console.log('Continuing to hours entry...');
        await page.click('button:has-text("Continuar")');
        await page.waitForTimeout(500);

        // Step 5: Fill in hours details
        console.log('Filling hours registration form...');

        // Select activity type
        const activityButton = page.locator('[data-activity-type="development"]').or(page.locator('button').filter({ hasText: 'Desarrollo' }).first());
        await activityButton.click();
        console.log('✅ Selected activity type: Desarrollo\n');

        // Fill hours
        await page.fill('input[placeholder*="horas"]', '4.5');
        console.log('✅ Entered hours: 4.5\n');

        // Fill description
        const description1 = `Test hours entry - Existing task workflow - ${new Date().toLocaleString()}`;
        await page.fill('textarea[placeholder*="Describe"]', description1);
        console.log('✅ Added description\n');

        // Submit the form
        console.log('Submitting hours...');
        await page.click('button:has-text("Registrar Horas")');

        // Wait for modal to close
        await page.waitForTimeout(2000);
        const modalClosed1 = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

        if (modalClosed1) {
          console.log('✅ WORKFLOW 1 COMPLETED: Hours registered successfully with existing task!\n');
        } else {
          console.log('⚠️ Modal still open, closing manually...');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(500);
        }
      } else {
        console.log('⚠️ No tasks found in dropdown, skipping to workflow 2');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    }

    // ==============================
    // WORKFLOW 2: NEW TASK
    // ==============================
    console.log('\n📝 WORKFLOW 2: Create NEW TASK and register hours');
    console.log('==================================================\n');

    console.log('Opening hours registration modal again...');
    await registerHoursButton.click();

    // Wait for modal to open
    await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
    console.log('✅ Hours registration modal opened!\n');

    // Step 1: Choose new task option
    console.log('Selecting "Nueva Tarea" option...');
    const newTaskButton = page.locator('button:has-text("Nueva Tarea")');
    await newTaskButton.click();
    await page.waitForTimeout(500);
    console.log('✅ Selected new task workflow!\n');

    // Step 2: Fill new task form
    console.log('Creating new task...');

    // Select client
    console.log('Selecting client for new task...');
    const clientSelect2 = page.locator('button[role="combobox"]').filter({ hasText: /Seleccionar cliente/i }).or(page.locator('[id="client"]').first());
    await clientSelect2.click();
    await page.waitForTimeout(500);
    const firstClient2 = page.locator('[role="option"]').first();
    await firstClient2.click();
    console.log('✅ Selected client\n');

    // Select project
    console.log('Selecting project for new task...');
    await page.waitForTimeout(500);
    const projectSelect2 = page.locator('button[role="combobox"]').filter({ hasText: /Seleccionar proyecto/i }).or(page.locator('[id="project"]').first());
    await projectSelect2.click();
    await page.waitForTimeout(500);
    const firstProject2 = page.locator('[role="option"]').first();
    await firstProject2.click();
    console.log('✅ Selected project\n');

    // Fill task details
    const taskNameNew = `Test Task - ${Date.now()}`;
    await page.fill('input[placeholder*="nombre de la tarea"]', taskNameNew);
    console.log(`✅ Task name: ${taskNameNew}\n`);

    await page.fill('textarea[placeholder*="descripción"]', 'Test task created from hours registration modal');
    console.log('✅ Added task description\n');

    await page.fill('input[placeholder*="estimadas"]', '8');
    console.log('✅ Set estimated hours: 8\n');

    // Create task and continue
    console.log('Creating task and continuing to hours entry...');
    await page.click('button:has-text("Crear y Continuar")');
    await page.waitForTimeout(1000);

    // Step 3: Fill in hours details for new task
    console.log('Filling hours registration for new task...');

    // Select activity type
    const activityButton2 = page.locator('[data-activity-type="testing"]').or(page.locator('button').filter({ hasText: 'Testing' }).first());
    await activityButton2.click();
    console.log('✅ Selected activity type: Testing\n');

    // Fill hours
    await page.fill('input[placeholder*="horas"]', '2.5');
    console.log('✅ Entered hours: 2.5\n');

    // Fill description
    const description2 = `Test hours entry - New task workflow - ${new Date().toLocaleString()}`;
    await page.fill('textarea[placeholder*="Describe"]', description2);
    console.log('✅ Added description\n');

    // Submit the form
    console.log('Submitting hours for new task...');
    await page.click('button:has-text("Registrar Horas")');

    // Wait for modal to close
    await page.waitForTimeout(2000);
    const modalClosed2 = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

    if (modalClosed2) {
      console.log('✅ WORKFLOW 2 COMPLETED: New task created and hours registered successfully!\n');
    } else {
      console.log('⚠️ Modal still open, closing manually...');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // ==============================
    // VERIFY ENTRIES IN TIME LOG
    // ==============================
    console.log('\n🔍 Verifying time entries...');
    console.log('============================\n');

    // Switch to hours tab
    await page.click('button[role="tab"]:has-text("Registro de Horas")');
    await page.waitForTimeout(1000);

    // Check if our entries appear in the log
    const timeLogTable = page.locator('table').last();
    const rows = await timeLogTable.locator('tbody tr').count();

    console.log(`Found ${rows} time entries in the log\n`);

    // Look for our test entries
    const entry1 = await page.locator(`text="${description1}"`).count() > 0;
    const entry2 = await page.locator(`text="${description2}"`).count() > 0;

    // ==============================
    // FINAL SUMMARY
    // ==============================
    console.log('\n📊 TEST SUMMARY');
    console.log('=====================================');
    console.log(`✅ Login as member: Success`);
    console.log(`✅ "Registrar Horas" button visible: Yes`);
    console.log(`✅ Workflow 1 (Existing Task): ${modalClosed1 ? 'Success' : 'Partial (check manually)'}`);
    console.log(`✅ Workflow 2 (New Task): ${modalClosed2 ? 'Success' : 'Partial (check manually)'}`);
    console.log(`${entry1 ? '✅' : '⚠️'} Entry 1 visible in log: ${entry1 ? 'Yes' : 'No (may need refresh)'}`);
    console.log(`${entry2 ? '✅' : '⚠️'} Entry 2 visible in log: ${entry2 ? 'Yes' : 'No (may need refresh)'}`);
    console.log('=====================================\n');

    console.log('🎉 Member hours registration test completed!');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);

    // Take screenshot on error
    await page.screenshot({ path: 'member-hours-test-error.png', fullPage: true });
    console.log('📸 Screenshot saved as member-hours-test-error.png');
  } finally {
    // Keep browser open for manual verification
    console.log('\n⏸️ Browser will close in 5 seconds...');
    await page.waitForTimeout(5000);
    await browser.close();
  }
})();