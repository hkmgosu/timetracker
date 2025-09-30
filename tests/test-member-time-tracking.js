const { chromium } = require('playwright');

async function testMemberTimeTracking() {
    console.log('👤 Testing MEMBER role time tracking workflow...');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 1500,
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
        // Login as member/leader - using member@gux.tech (LEADER role but can register time)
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
        await page.waitForTimeout(3000);

        // Check if member can see "Registrar Horas" button
        console.log('🕒 Checking time tracking functionality...');
        const registerHoursButtons = await page.locator('button:has-text("Registrar Horas")').count();
        console.log(`📊 Found ${registerHoursButtons} "Registrar Horas" buttons`);

        if (registerHoursButtons > 0) {
            // Test 1: Register hours for existing task
            console.log('🎯 Test 1: Registering hours for existing task...');
            await page.click('button:has-text("Registrar Horas")');
            await page.waitForSelector('[role="dialog"]');
            console.log('✅ Hours registration modal opened');

            // Fill the time registration form
            console.log('📝 Filling time registration form...');

            // Select client first (if available)
            const clientSelector = await page.locator('select, [role="combobox"]').first();
            if (await clientSelector.count() > 0) {
                await clientSelector.click();
                await page.waitForTimeout(1000);
                const clientOptions = page.locator('[role="option"]');
                if (await clientOptions.count() > 0) {
                    await clientOptions.first().click();
                    console.log('✅ Client selected');
                    await page.waitForTimeout(1500);
                }
            }

            // Select project
            const projectSelectors = await page.locator('select, [role="combobox"]').count();
            if (projectSelectors > 1) {
                await page.locator('select, [role="combobox"]').nth(1).click();
                await page.waitForTimeout(1000);
                const projectOptions = page.locator('[role="option"]');
                if (await projectOptions.count() > 0) {
                    await projectOptions.first().click();
                    console.log('✅ Project selected');
                    await page.waitForTimeout(1500);
                }
            }

            // Select or create task
            const taskSelectors = await page.locator('select, [role="combobox"]').count();
            if (taskSelectors > 2) {
                await page.locator('select, [role="combobox"]').nth(2).click();
                await page.waitForTimeout(1000);
                const taskOptions = page.locator('[role="option"]');

                if (await taskOptions.count() > 0) {
                    // Use existing task
                    await taskOptions.first().click();
                    console.log('✅ Existing task selected');
                } else {
                    // Create new task option might be available
                    const newTaskButton = page.locator('button:has-text("Nueva Tarea"), button:has-text("Crear Tarea")');
                    if (await newTaskButton.count() > 0) {
                        await newTaskButton.click();
                        console.log('🆕 Creating new task...');

                        // Fill task creation fields
                        await page.fill('input[placeholder*="nombre"], input[name*="name"]', 'Member Test Task');
                        await page.fill('textarea[placeholder*="descripcion"], textarea[name*="description"]', 'Task created by member for time tracking test');
                        await page.fill('input[type="number"]', '3'); // estimated hours

                        // Select activity type
                        const activitySelector = page.locator('select:has(option[value*="development"]), [role="combobox"]:has([role="option"]:has-text("Desarrollo"))');
                        if (await activitySelector.count() > 0) {
                            await activitySelector.click();
                            await page.waitForTimeout(500);
                            await page.click('[role="option"]:has-text("Desarrollo"), option[value="development"]');
                        }

                        console.log('✅ Task creation form filled');
                    }
                }
            }

            // Fill time tracking specific fields
            console.log('⏱️ Filling time tracking fields...');

            // Hours worked
            const hoursInput = page.locator('input[type="number"]:not([readonly]):not([disabled])').last();
            await hoursInput.fill('2.5');

            // Description
            const descriptionInput = page.locator('textarea').last();
            await descriptionInput.fill('Member time tracking test - development work completed');

            // Date (if not auto-filled)
            const dateInput = page.locator('input[type="date"]');
            if (await dateInput.count() > 0) {
                const today = new Date().toISOString().split('T')[0];
                await dateInput.fill(today);
            }

            console.log('✅ Time registration form completed');

            // Submit the time entry
            console.log('🚀 Submitting time entry...');
            await page.waitForTimeout(1000);

            const submitButton = page.locator('button:has-text("Registrar"), button:has-text("Guardar"), button[type="submit"]').last();
            await submitButton.click();
            console.log('✅ Submit button clicked');

            // Wait for response
            console.log('⏳ Waiting for API response...');
            await page.waitForTimeout(5000);

            // Check for success/error messages
            const successToast = await page.locator('text*="exitoso", text*="registrado", text*="creado"').count();
            const errorToast = await page.locator('text*="Error", text*="error"').count();

            if (successToast > 0) {
                console.log('🎉 SUCCESS: Time entry created successfully!');
            } else if (errorToast > 0) {
                console.log('❌ ERROR: Time entry creation failed');
            } else {
                console.log('⚠️ No clear success/error message - checking modal state...');
                const modalOpen = await page.locator('[role="dialog"]').count();
                if (modalOpen === 0) {
                    console.log('✅ Modal closed - time entry likely created');
                } else {
                    console.log('⚠️ Modal still open - may need investigation');
                }
            }

            await page.screenshot({ path: 'member-time-tracking-test.png', fullPage: true });
            console.log('📸 Member time tracking test screenshot saved');

        } else {
            console.log('❌ No "Registrar Horas" buttons found - checking member permissions...');

            // Check if there are any tasks visible to member
            const taskRows = await page.locator('tr, .task-row, [data-testid*="task"]').count();
            console.log(`📋 Found ${taskRows} task elements on page`);

            // Check role-based UI elements
            const createTaskButton = await page.locator('button:has-text("Crear Tarea"), button:has-text("Nueva Tarea")').count();
            console.log(`🔧 Found ${createTaskButton} task creation buttons (should be hidden for members)`);
        }

        // Test 2: Navigate to time entries view
        console.log('📊 Test 2: Checking time entries view...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForTimeout(2000);

        // Look for time entries tab or section
        const timeEntriesTab = page.locator('button:has-text("Registro"), [role="tab"]:has-text("Registro"), a[href*="time"]');
        if (await timeEntriesTab.count() > 0) {
            await timeEntriesTab.first().click();
            await page.waitForTimeout(2000);
            console.log('✅ Navigated to time entries section');

            // Check if member can see their time entries
            const timeEntries = await page.locator('tr, .time-entry, [data-testid*="time"]').count();
            console.log(`📋 Found ${timeEntries} time entries visible to member`);
        }

    } catch (error) {
        console.error('❌ Member time tracking test failed:', error.message);
        await page.screenshot({ path: 'member-test-error.png', fullPage: true });
    }

    // Keep browser open for inspection
    console.log('🔍 Keeping browser open for 15 seconds for manual inspection...');
    await page.waitForTimeout(15000);

    await browser.close();
    console.log('✅ Member time tracking test completed');
}

testMemberTimeTracking().catch(console.error);