const { chromium } = require('playwright');

async function testMemberCompleteWorkflow() {
    console.log('👤 Testing COMPLETE MEMBER workflow: Nueva Tarea + Register Hours...');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 2000,
    });

    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    // Listen to console logs and API calls
    page.on('console', msg => {
        if (msg.text().includes('🔍') || msg.text().includes('TimeEntries') || msg.text().includes('Creating task')) {
            console.log('📄 PAGE:', msg.text());
        }
    });

    page.on('request', request => {
        if (request.url().includes('/api/tasks') || request.url().includes('/api/time-entries')) {
            console.log(`🌐 ${request.method()} ${request.url().split('/api/')[1]} - API CALL MADE!`);
            if (request.method() === 'POST') {
                console.log('🌐 Request data:', request.postData());
            }
        }
    });

    page.on('response', response => {
        if (response.url().includes('/api/tasks') || response.url().includes('/api/time-entries')) {
            console.log(`🌐 Response status: ${response.status()}`);
            if (response.status() !== 200 && response.status() !== 201) {
                response.text().then(text => {
                    console.log('🌐 Error response:', text);
                });
            }
        }
    });

    try {
        // Login as member/leader
        console.log('🔐 Logging in as member@gux.tech (LEADER role - can register time)...');
        await page.goto('http://localhost:3000/login');
        await page.waitForSelector('input[type="email"]');

        await page.fill('input[type="email"]', 'member@gux.tech');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard');
        console.log('✅ Logged in successfully as LEADER (Miembro Equipo from Gladiadores team)');

        // Navigate to tasks page to see member view
        console.log('📋 Navigating to tasks page (member view)...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForSelector('h1');
        await page.waitForTimeout(4000); // Wait for page to fully load

        // Check if member can see "Registrar Horas" button
        console.log('🕒 Testing time tracking functionality...');
        const registerHoursButtons = await page.locator('button:has-text("Registrar Horas")').count();
        console.log(`📊 Found ${registerHoursButtons} "Registrar Horas" buttons`);

        if (registerHoursButtons > 0) {
            // Test: Register hours with "Nueva Tarea" option
            console.log('🎯 Test: Complete workflow - Nueva Tarea + Register Hours...');
            await page.click('button:has-text("Registrar Horas")');
            await page.waitForSelector('[role="dialog"]');
            console.log('✅ Hours registration modal opened');

            // Wait for the modal to settle
            await page.waitForTimeout(2000);

            // Click on "Nueva Tarea" option
            console.log('🆕 Selecting "Nueva Tarea" option...');
            const nuevaTareaButton = page.locator('button:has-text("Nueva Tarea"), div:has-text("Nueva Tarea")').first();
            await nuevaTareaButton.click();
            console.log('✅ "Nueva Tarea" option selected');

            await page.waitForTimeout(3000); // Wait for form to show

            // Fill the task creation form (simplified approach)
            console.log('📝 Filling task creation form...');

            // First, try to find and select a client using a more robust approach
            console.log('🏢 Selecting client...');
            const clientSelectors = await page.locator('select, [role="combobox"]').count();
            console.log(`Found ${clientSelectors} dropdown selectors`);

            if (clientSelectors > 0) {
                // Use force: true to bypass overlay issues
                try {
                    await page.locator('select, [role="combobox"]').first().click({ force: true });
                    await page.waitForTimeout(1000);

                    // Look for any available client option
                    const clientOptions = page.locator('[role="option"]').first();
                    if (await clientOptions.count() > 0) {
                        await clientOptions.click({ force: true });
                        console.log('✅ Client selected');
                        await page.waitForTimeout(1500);
                    }
                } catch (error) {
                    console.log('⚠️ Client selection failed, trying alternative method...');
                    // Try selecting via keyboard
                    await page.keyboard.press('Tab'); // Move to first dropdown
                    await page.keyboard.press('Enter'); // Open dropdown
                    await page.waitForTimeout(500);
                    await page.keyboard.press('ArrowDown'); // Select first option
                    await page.keyboard.press('Enter'); // Confirm selection
                    console.log('✅ Client selected via keyboard');
                }
            }

            // Select project (second dropdown)
            console.log('📂 Selecting project...');
            if (clientSelectors > 1) {
                try {
                    await page.locator('select, [role="combobox"]').nth(1).click({ force: true });
                    await page.waitForTimeout(1000);

                    const projectOptions = page.locator('[role="option"]').first();
                    if (await projectOptions.count() > 0) {
                        await projectOptions.click({ force: true });
                        console.log('✅ Project selected');
                        await page.waitForTimeout(1500);
                    }
                } catch (error) {
                    console.log('⚠️ Project selection failed, continuing...');
                }
            }

            // Fill task name (direct input approach)
            console.log('📋 Filling task name...');
            const taskNameInput = page.locator('input[placeholder*="nombre"], input[name*="name"]').first();
            if (await taskNameInput.count() > 0) {
                await taskNameInput.fill('Member Test Task - Complete Workflow');
                console.log('✅ Task name filled');
            }

            // Fill task description
            console.log('📝 Filling task description...');
            const descriptionInput = page.locator('textarea[placeholder*="descripcion"], textarea[name*="description"]').first();
            if (await descriptionInput.count() > 0) {
                await descriptionInput.fill('Task created by member for complete time tracking test workflow');
                console.log('✅ Task description filled');
            }

            // Fill estimated hours
            console.log('⏱️ Filling estimated hours...');
            const hoursInput = page.locator('input[type="number"]').first();
            if (await hoursInput.count() > 0) {
                await hoursInput.fill('4');
                console.log('✅ Estimated hours filled');
            }

            // Fill activity type (if available)
            console.log('🎯 Selecting activity type...');
            const activityDropdown = page.locator('select').last();
            if (await activityDropdown.count() > 0) {
                await activityDropdown.selectOption('development');
                console.log('✅ Activity type selected');
            }

            // Fill time tracking fields
            console.log('⏰ Filling time tracking fields...');

            // Hours worked (should be a different input than estimated hours)
            const timeHoursInput = page.locator('input[type="number"]').last();
            await timeHoursInput.fill('2.5');
            console.log('✅ Hours worked filled');

            // Time description
            const timeDescriptionInput = page.locator('textarea').last();
            await timeDescriptionInput.fill('Member time tracking test - development work completed via Nueva Tarea workflow');
            console.log('✅ Time description filled');

            // Submit the complete form
            console.log('🚀 Submitting complete form (task + time entry)...');
            await page.waitForTimeout(1000);

            // Look for submit button
            const submitButton = page.locator('button:has-text("Registrar"), button:has-text("Guardar"), button:has-text("Crear"), button[type="submit"]').last();
            await submitButton.click({ force: true });
            console.log('✅ Submit button clicked');

            // Wait for response and check for success
            console.log('⏳ Waiting for API response...');
            await page.waitForTimeout(8000); // Give more time for processing

            // Check for success/error messages
            const successToast = await page.locator('text*="exitoso", text*="registrado", text*="creado"').count();
            const errorToast = await page.locator('text*="Error", text*="error"').count();

            if (successToast > 0) {
                console.log('🎉 SUCCESS: Complete workflow completed successfully!');
                console.log('✅ Task created AND time entry registered in single workflow');
            } else if (errorToast > 0) {
                console.log('❌ ERROR: Complete workflow failed');
                // Get error text
                const errorText = await page.locator('text*="Error", text*="error"').first().textContent();
                console.log('❌ Error details:', errorText);
            } else {
                console.log('⚠️ No clear success/error message - checking modal state...');
                const modalOpen = await page.locator('[role="dialog"]').count();
                if (modalOpen === 0) {
                    console.log('✅ Modal closed - workflow likely completed successfully');
                } else {
                    console.log('⚠️ Modal still open - may need investigation');
                }
            }

            await page.screenshot({ path: 'member-complete-workflow-test.png', fullPage: true });
            console.log('📸 Complete workflow screenshot saved');

        } else {
            console.log('❌ No "Registrar Horas" buttons found - member permissions issue');
        }

        // Keep browser open for inspection
        console.log('🔍 Keeping browser open for 20 seconds for manual inspection...');
        await page.waitForTimeout(20000);

    } catch (error) {
        console.error('❌ Member complete workflow test failed:', error.message);
        await page.screenshot({ path: 'member-workflow-error.png', fullPage: true });
    }

    await browser.close();
    console.log('✅ Member complete workflow test completed');
}

testMemberCompleteWorkflow().catch(console.error);