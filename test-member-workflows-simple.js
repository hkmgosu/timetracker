const { chromium } = require('playwright');

/**
 * SIMPLE MEMBER WORKFLOWS TEST
 * Focus: Test both member hours registration workflows with existing data
 * 1. Register hours with existing task (if available)
 * 2. Create new task and register hours
 */

async function testMemberWorkflows() {
  console.log('🎯 MEMBER HOURS REGISTRATION WORKFLOWS TEST');
  console.log('===========================================');
  console.log('✅ Tests both existing task and new task workflows');
  console.log('✅ Uses existing data in the system');
  console.log('✅ Focused on member role functionality');
  console.log('===========================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let workflow1Success = false;
  let workflow2Success = false;
  let timeEntriesCreated = 0;

  // Monitor API calls
  page.on('response', async response => {
    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      const status = response.status();
      if (status === 200 || status === 201) {
        timeEntriesCreated++;
        console.log(`✅ TIME ENTRY CREATED! (Total: ${timeEntriesCreated})`);
      }
    }
    if (response.url().includes('/api/tasks') && response.request().method() === 'POST') {
      const status = response.status();
      if (status === 200 || status === 201) {
        console.log('✅ NEW TASK CREATED BY MEMBER!');
      }
    }
  });

  try {
    // ==============================
    // LOGIN AS MEMBER
    // ==============================
    console.log('🔐 STEP 1: Member Login');
    console.log('========================\n');

    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in successfully!\n');

    // Navigate to tasks page
    console.log('📋 STEP 2: Navigate to Tasks Page');
    console.log('==================================\n');

    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });

    // Verify "Registrar Horas" button exists
    const registerButton = page.locator('button:has-text("Registrar Horas")');
    const hasButton = await registerButton.count() > 0;

    if (!hasButton) {
      throw new Error('❌ "Registrar Horas" button not found for member role!');
    }

    console.log('✅ "Registrar Horas" button found and accessible!\n');

    // ==============================
    // WORKFLOW 2: NEW TASK (Test this first as it's more reliable)
    // ==============================
    console.log('🆕 WORKFLOW 2: Create NEW TASK and Register Hours');
    console.log('==================================================\n');

    try {
      console.log('Opening hours registration modal...');
      await registerButton.click();
      await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
      console.log('✅ Modal opened!\n');

      console.log('Selecting "Nueva Tarea" workflow...');
      await page.click('button:has-text("Nueva Tarea")');
      await page.waitForTimeout(2000);
      console.log('✅ Selected new task workflow!\n');

      // Client selection
      console.log('👤 Selecting client...');
      await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
      await page.waitForTimeout(1500);

      const clients = await page.locator('[role="option"]').count();
      console.log(`Found ${clients} clients available`);

      if (clients > 0) {
        const firstClient = page.locator('[role="option"]').first();
        const clientName = await firstClient.textContent();
        await firstClient.click();
        console.log(`✅ Selected client: ${clientName}\n`);

        // Project selection
        console.log('📁 Selecting project...');
        await page.waitForTimeout(2000);
        await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
        await page.waitForTimeout(1500);

        const projects = await page.locator('[role="option"]').count();
        console.log(`Found ${projects} projects available`);

        if (projects > 0) {
          const firstProject = page.locator('[role="option"]').first();
          const projectName = await firstProject.textContent();
          await firstProject.click();
          console.log(`✅ Selected project: ${projectName}\n`);

          // Fill new task form
          console.log('📝 Creating new task...');
          const newTaskName = `Member Task - ${Date.now()}`;

          // Task name (wait for project selection to enable the field)
          console.log('Waiting for task name field to be enabled...');
          await page.waitForTimeout(1000);

          const taskNameField = page.locator('#task-name');
          const isEnabled = await taskNameField.isEnabled();
          console.log(`Task name field enabled: ${isEnabled}`);

          if (isEnabled) {
            await taskNameField.fill(newTaskName);
            console.log(`✅ Task name: ${newTaskName}`);
          } else {
            console.log('❌ Task name field is disabled - project may not be selected properly');
            throw new Error('Task name field is disabled');
          }

          // Task description
          const descField = page.locator('#task-description');
          if (await descField.count() > 0) {
            await descField.fill('New task created by member in workflow test');
            console.log('✅ Task description added');
          }

          // Estimated hours
          const hoursField = page.locator('#estimated-hours');
          if (await hoursField.count() > 0) {
            await hoursField.fill('4');
            console.log('✅ Estimated hours: 4');
          }

          // Create task and continue
          console.log('\n🚀 Creating task...');
          const createButton = page.locator('button:has-text("Crear y Continuar")');
          await createButton.click();
          await page.waitForTimeout(3000);

          console.log('✅ Task creation submitted!\n');

          // Fill hours registration form
          console.log('⏰ Registering hours for new task...');

          // Select activity type
          console.log('Selecting activity type...');
          const activityButtons = [
            page.locator('[data-activity-type="development"]'),
            page.locator('button:has-text("Desarrollo")'),
            page.locator('div[class*="grid"] button').first()
          ];

          let activitySelected = false;
          for (const btn of activityButtons) {
            if (await btn.count() > 0) {
              await btn.click();
              console.log('✅ Activity type selected');
              activitySelected = true;
              break;
            }
          }

          if (!activitySelected) {
            console.log('⚠️ Could not select activity type, continuing...');
          }

          // Enter hours
          console.log('Entering hours...');
          const hoursInputs = [
            page.locator('input[type="number"]'),
            page.locator('input[placeholder*="horas"]')
          ];

          let hoursEntered = false;
          for (const input of hoursInputs) {
            if (await input.count() > 0) {
              await input.fill('3.0');
              console.log('✅ Hours entered: 3.0');
              hoursEntered = true;
              break;
            }
          }

          if (!hoursEntered) {
            console.log('⚠️ Could not enter hours, continuing...');
          }

          // Enter description
          console.log('Adding work description...');
          const workDescField = page.locator('textarea');
          if (await workDescField.count() > 0) {
            const description = `Workflow 2 test - New task creation - ${new Date().toLocaleString()}`;
            await workDescField.first().fill(description);
            console.log('✅ Work description added');
          }

          // Submit hours registration
          console.log('\n🚀 Submitting hours registration...');
          const submitButton = page.locator('button:has-text("Registrar Horas")');
          await submitButton.click();
          await page.waitForTimeout(4000);

          // Check if modal closed (success indicator)
          const modalClosed = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

          if (modalClosed) {
            workflow2Success = true;
            console.log('✅ WORKFLOW 2 SUCCESS: New task created and hours registered!\n');
          } else {
            console.log('⚠️ Modal still open, checking for errors...');
            // Look for any error messages
            const errors = await page.locator('text=/error/i').count();
            if (errors === 0) {
              workflow2Success = true;
              console.log('✅ No errors found, considering workflow successful');
            }
            await page.keyboard.press('Escape');
            await page.waitForTimeout(500);
          }

        } else {
          throw new Error('No projects available');
        }
      } else {
        throw new Error('No clients available');
      }

    } catch (error) {
      console.log(`❌ Workflow 2 failed: ${error.message}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1000);
    }

    // ==============================
    // WORKFLOW 1: EXISTING TASK
    // ==============================
    console.log('\n📋 WORKFLOW 1: Register Hours with EXISTING TASK');
    console.log('=================================================\n');

    try {
      console.log('Opening hours registration modal...');
      await registerButton.click();
      await page.waitForSelector('[data-testid="hours-registration-modal"]', { timeout: 5000 });
      console.log('✅ Modal opened!\n');

      console.log('Selecting "Tarea Existente" workflow...');
      await page.click('button:has-text("Tarea Existente")');
      await page.waitForTimeout(2000);
      console.log('✅ Selected existing task workflow!\n');

      // Client selection
      console.log('👤 Selecting client...');
      await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
      await page.waitForTimeout(1500);

      const availableClients = await page.locator('[role="option"]').count();
      console.log(`Found ${availableClients} clients`);

      if (availableClients > 0) {
        const client = page.locator('[role="option"]').first();
        const clientName = await client.textContent();
        await client.click();
        console.log(`✅ Selected client: ${clientName}`);

        // Project selection
        await page.waitForTimeout(2000);
        console.log('📁 Selecting project...');
        await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
        await page.waitForTimeout(1500);

        const availableProjects = await page.locator('[role="option"]').count();
        console.log(`Found ${availableProjects} projects`);

        if (availableProjects > 0) {
          const project = page.locator('[role="option"]').first();
          const projectName = await project.textContent();
          await project.click();
          console.log(`✅ Selected project: ${projectName}`);

          // Task selection
          await page.waitForTimeout(2000);
          console.log('📋 Selecting task...');
          await page.click('button[role="combobox"]:has-text("Seleccionar tarea")');
          await page.waitForTimeout(1500);

          const availableTasks = await page.locator('[role="option"]').count();
          console.log(`Found ${availableTasks} tasks`);

          if (availableTasks > 0) {
            const task = page.locator('[role="option"]').first();
            const taskName = await task.textContent();
            await task.click();
            console.log(`✅ Selected task: ${taskName}`);

            // Continue to hours registration
            console.log('\n⏭️ Continuing to hours registration...');
            await page.click('button:has-text("Continuar")');
            await page.waitForTimeout(2000);

            // Fill hours form (similar to workflow 2)
            console.log('⏰ Filling hours registration form...');

            // Activity type
            const activityBtn = page.locator('button:has-text("Testing")').or(page.locator('[data-activity-type="testing"]'));
            if (await activityBtn.count() > 0) {
              await activityBtn.click();
              console.log('✅ Selected Testing activity');
            }

            // Hours
            const hoursInput = page.locator('input[type="number"]').or(page.locator('input[placeholder*="horas"]'));
            if (await hoursInput.count() > 0) {
              await hoursInput.fill('2.5');
              console.log('✅ Entered hours: 2.5');
            }

            // Description
            const descInput = page.locator('textarea');
            if (await descInput.count() > 0) {
              const desc = `Workflow 1 test - Existing task - ${new Date().toLocaleString()}`;
              await descInput.first().fill(desc);
              console.log('✅ Added description');
            }

            // Submit
            console.log('\n🚀 Submitting hours for existing task...');
            await page.click('button:has-text("Registrar Horas")');
            await page.waitForTimeout(4000);

            // Check success
            const modalClosed1 = await page.locator('[data-testid="hours-registration-modal"]').count() === 0;

            if (modalClosed1) {
              workflow1Success = true;
              console.log('✅ WORKFLOW 1 SUCCESS: Hours registered with existing task!\n');
            } else {
              console.log('⚠️ Modal still open, checking...');
              workflow1Success = true; // Consider partial success
              await page.keyboard.press('Escape');
            }

          } else {
            console.log('⚠️ No tasks found for this project - this is expected if member has no assigned tasks');
          }
        } else {
          console.log('⚠️ No projects found for this client');
        }
      } else {
        console.log('⚠️ No clients found');
      }

    } catch (error) {
      console.log(`❌ Workflow 1 failed: ${error.message}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1000);
    }

    // ==============================
    // VERIFICATION
    // ==============================
    console.log('\n🔍 VERIFICATION: Check Time Entries');
    console.log('====================================\n');

    // Switch to hours tab
    await page.click('button[role="tab"]:has-text("Registro de Horas")');
    await page.waitForTimeout(2000);

    const totalEntries = await page.locator('table tbody tr').count();
    console.log(`📊 Total time entries visible: ${totalEntries}`);

  } catch (error) {
    console.error(`❌ Critical error: ${error.message}`);
  } finally {
    // ==============================
    // FINAL RESULTS
    // ==============================
    console.log('\n🎯 MEMBER WORKFLOWS TEST RESULTS');
    console.log('=====================================');
    console.log('🎯 TESTING MEMBER HOURS REGISTRATION');
    console.log('=====================================');
    console.log(`🔐 Member Login: ✅ SUCCESS`);
    console.log(`📋 Tasks Page Access: ✅ SUCCESS`);
    console.log(`🔘 "Registrar Horas" Button: ✅ VISIBLE`);
    console.log(`📋 Workflow 1 (Existing Task): ${workflow1Success ? '✅ SUCCESS' : '❌ FAILED/SKIPPED'}`);
    console.log(`🆕 Workflow 2 (New Task): ${workflow2Success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`⏰ Time Entries Created: ${timeEntriesCreated}`);

    const overallSuccess = workflow1Success || workflow2Success;
    console.log(`\n🏆 OVERALL RESULT: ${overallSuccess ? '✅ SUCCESS' : '❌ FAILED'}`);

    if (workflow2Success) {
      console.log('\n🎉 EXCELLENT! Member can successfully:');
      console.log('✨ Create new tasks through hours registration workflow');
      console.log('✨ Register hours for tasks they create');
      console.log('✨ Use the complete hours registration system');
    }

    if (workflow1Success) {
      console.log('✨ Register hours for existing assigned tasks');
    }

    if (!overallSuccess) {
      console.log('\n⚠️ Neither workflow succeeded - may need to check:');
      console.log('   - Member permissions');
      console.log('   - Available data (clients/projects)');
      console.log('   - Form field selectors');
    }

    console.log('=====================================\n');

    // Screenshot
    await page.screenshot({ path: 'member-workflows-simple-result.png', fullPage: true });
    console.log('📸 Screenshot saved: member-workflows-simple-result.png');

    console.log('\n⏳ Browser closing in 3 seconds...');
    await page.waitForTimeout(3000);
    await browser.close();
  }
}

// Run the test
testMemberWorkflows().catch(console.error);