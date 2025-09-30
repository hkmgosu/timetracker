const { chromium } = require('playwright');

async function testFullMemberWorkflow() {
    console.log('🎯 Testing COMPLETE member workflow: Nueva Tarea + Time Registration...');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 1000,
    });

    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    // Monitor API calls
    page.on('request', request => {
        if (request.url().includes('/api/tasks') || request.url().includes('/api/time-entries')) {
            console.log(`🌐 ${request.method()} ${request.url().split('/api/')[1]}`);
            if (request.method() === 'POST') {
                console.log('📤 POST data:', request.postData());
            }
        }
    });

    page.on('response', response => {
        if (response.url().includes('/api/tasks') || response.url().includes('/api/time-entries')) {
            console.log(`📥 Response: ${response.status()} ${response.url().split('/api/')[1]}`);
            if (response.status() >= 400) {
                response.text().then(text => {
                    console.log('❌ Error response:', text);
                });
            }
        }
    });

    try {
        // Step 1: Login
        console.log('🔐 Step 1: Login as member@gux.tech...');
        await page.goto('http://localhost:3000/login');
        await page.waitForSelector('input[type="email"]');

        await page.fill('input[type="email"]', 'member@gux.tech');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard');
        console.log('✅ Login successful');

        // Step 2: Navigate to tasks
        console.log('📋 Step 2: Navigate to tasks page...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForSelector('h1');
        await page.waitForTimeout(3000);

        // Step 3: Open "Registrar Horas" modal
        console.log('🎯 Step 3: Click "Registrar Horas"...');
        await page.click('button:has-text("Registrar Horas")');
        await page.waitForSelector('[role="dialog"]');
        console.log('✅ Modal opened');

        // Step 4: Click "Nueva Tarea"
        console.log('🆕 Step 4: Click "Nueva Tarea"...');
        await page.waitForTimeout(2000);
        await page.click('button:has-text("Nueva Tarea")');
        console.log('✅ "Nueva Tarea" selected');

        // Step 5: Fill FIRST TAB - Task Creation Form
        console.log('📝 Step 5: Fill FIRST TAB - Task Creation Form...');
        await page.waitForTimeout(3000);

        // Select CLIENT dropdown (using specific ID)
        console.log('🏢 Selecting client dropdown...');
        const clientDropdown = page.locator('#new-task-client');
        await clientDropdown.click({ force: true });
        await page.waitForTimeout(1000);
        console.log('✅ Client dropdown clicked');

        // Select first available client option
        const clientOptions = page.locator('[role="option"]');
        const clientCount = await clientOptions.count();
        console.log(`Found ${clientCount} client options`);

        if (clientCount > 0) {
            await clientOptions.first().click({ force: true });
            console.log('✅ Client selected');
            await page.waitForTimeout(2000);
        }

        // Select PROJECT dropdown (using specific ID, should be enabled now)
        console.log('📂 Selecting project dropdown...');
        const projectDropdown = page.locator('#new-task-project');
        await projectDropdown.click({ force: true });
        await page.waitForTimeout(1000);
        console.log('✅ Project dropdown clicked');

        const projectOptions = page.locator('[role="option"]');
        const projectCount = await projectOptions.count();
        console.log(`Found ${projectCount} project options`);

        if (projectCount > 0) {
            await projectOptions.first().click({ force: true });
            console.log('✅ Project selected');
            await page.waitForTimeout(2000);
        }

        // Fill task name (should be enabled now)
        console.log('📋 Filling task name...');
        const taskNameInput = page.locator('input#task-name');
        await taskNameInput.fill('Complete Member Workflow Test Task');
        console.log('✅ Task name filled');

        // Fill task description
        console.log('📝 Filling task description...');
        const descriptionInput = page.locator('textarea#task-description');
        await descriptionInput.fill('Test task created through Nueva Tarea workflow by member@gux.tech');
        console.log('✅ Task description filled');

        // Fill estimated hours
        console.log('⏱️ Filling estimated hours...');
        const hoursInput = page.locator('input#estimated-hours');
        await hoursInput.fill('4');
        console.log('✅ Estimated hours filled');

        // Step 6: Click "Crear y Continuar" to proceed to second tab
        console.log('🚀 Step 6: Click "Crear y Continuar" to go to second tab...');
        await page.waitForTimeout(2000);

        const continuarButton = page.locator('button:has-text("Crear y Continuar"), button:has-text("Continuar")');
        await continuarButton.click({ force: true });
        console.log('✅ "Continuar" button clicked');

        // Wait for transition to second tab
        await page.waitForTimeout(5000);

        // Step 7: Fill SECOND TAB - Time Registration Form
        console.log('⏰ Step 7: Fill SECOND TAB - Time Registration Form...');

        // Fill hours worked - look for number input in time registration section
        console.log('⏱️ Filling hours worked...');
        const timeHoursInputs = page.locator('input[type="number"]');
        const timeInputCount = await timeHoursInputs.count();
        console.log(`Found ${timeInputCount} number inputs`);

        // Use the last number input (should be the time hours input)
        if (timeInputCount > 0) {
            await timeHoursInputs.last().fill('2.5');
            console.log('✅ Hours worked filled');
        }

        // Fill time description - look for textarea in time registration section
        console.log('📝 Filling time description...');
        const timeDescInputs = page.locator('textarea');
        const textareaCount = await timeDescInputs.count();
        console.log(`Found ${textareaCount} textarea inputs`);

        // Use the last textarea (should be the time description)
        if (textareaCount > 0) {
            await timeDescInputs.last().fill('Member workflow test - task creation and time registration completed');
            console.log('✅ Time description filled');
        }

        // Step 8: Submit the complete workflow
        console.log('🚀 Step 8: Submit complete workflow (task + time entry)...');
        await page.waitForTimeout(2000);

        // Look for final submit button - should be "Registrar" for time entry
        const submitButton = page.locator('button:has-text("Registrar"), button:has-text("Guardar"), button[type="submit"]').last();
        await submitButton.click({ force: true });
        console.log('✅ Final submit button clicked');

        // Step 9: Wait for response and check success
        console.log('⏳ Step 9: Waiting for API response...');
        await page.waitForTimeout(8000);

        // Check for success/error messages
        const successMessages = await page.locator('text=exitoso, text=registrado, text=creado, text=éxito').count();
        const errorMessages = await page.locator('text=Error, text=error, text=falló').count();

        console.log(`Found ${successMessages} success messages, ${errorMessages} error messages`);

        if (successMessages > 0) {
            console.log('🎉 SUCCESS: Complete workflow completed!');
            console.log('✅ Task created AND time entry registered successfully');

            const successText = await page.locator('text=exitoso, text=registrado, text=creado').first().textContent();
            console.log('✅ Success message:', successText);
        } else if (errorMessages > 0) {
            console.log('❌ ERROR: Workflow failed');
            const errorText = await page.locator('text=Error, text=error').first().textContent();
            console.log('❌ Error details:', errorText);
        } else {
            console.log('⚠️ No clear success/error message - checking modal state...');
            const modalOpen = await page.locator('[role="dialog"]').count();
            if (modalOpen === 0) {
                console.log('✅ Modal closed - workflow likely completed');
            } else {
                console.log('⚠️ Modal still open - may need investigation');
                const modalContent = await page.locator('[role="dialog"]').textContent();
                console.log('📄 Current modal content:', modalContent.substring(0, 200));
            }
        }

        // Step 10: Verify in tasks list
        console.log('🔍 Step 10: Verify task appears in tasks list...');
        await page.waitForTimeout(3000);

        // Look for the newly created task
        const taskNames = page.locator('text="Complete Member Workflow Test Task"');
        const taskFound = await taskNames.count();

        if (taskFound > 0) {
            console.log('✅ NEW TASK FOUND in tasks list!');
        } else {
            console.log('⚠️ New task not immediately visible - may need page refresh');
        }

        // Take final screenshot
        await page.screenshot({ path: 'full-member-workflow-complete.png', fullPage: true });
        console.log('📸 Final screenshot saved');

        // Keep browser open for inspection
        console.log('🔍 Keeping browser open for 20 seconds for inspection...');
        await page.waitForTimeout(20000);

    } catch (error) {
        console.error('❌ Full member workflow test failed:', error.message);
        await page.screenshot({ path: 'full-workflow-error.png', fullPage: true });
    }

    await browser.close();
    console.log('✅ Full member workflow test completed');
}

testFullMemberWorkflow().catch(console.error);