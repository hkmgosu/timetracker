const { chromium } = require('playwright');

async function testNuevaTareaRobust() {
    console.log('🎯 Testing robust Nueva Tarea workflow with form initialization wait...');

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
        }
    });

    page.on('response', response => {
        if (response.url().includes('/api/tasks') || response.url().includes('/api/time-entries')) {
            console.log(`📥 Response: ${response.status()} ${response.url().split('/api/')[1]}`);
            if (response.status() === 201) {
                console.log('🎉 SUCCESS: Task created successfully!');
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

        // Step 5: Wait for form to fully initialize
        console.log('⏳ Step 5: Wait for form initialization...');
        await page.waitForTimeout(5000); // Longer wait for form setup

        // Step 6: Check if form is ready
        console.log('🔍 Step 6: Check form readiness...');

        // Wait for client dropdown to be ready
        console.log('🏢 Waiting for client dropdown...');
        await page.waitForSelector('select, [role="combobox"]', { timeout: 10000 });

        // Check if task name input becomes enabled
        console.log('📝 Checking task name input...');
        const taskNameInput = page.locator('input[placeholder*="nombre"], input[name*="name"], input[id*="name"]');

        // Wait up to 15 seconds for input to become enabled
        for (let i = 0; i < 15; i++) {
            const isEnabled = await taskNameInput.isEnabled();
            const isVisible = await taskNameInput.isVisible();
            console.log(`📊 Attempt ${i + 1}: Task input - Visible: ${isVisible}, Enabled: ${isEnabled}`);

            if (isEnabled && isVisible) {
                console.log('✅ Task name input is ready!');
                break;
            }

            await page.waitForTimeout(1000);
        }

        // Step 7: Try to select client first
        console.log('🏢 Step 7: Try client selection...');
        const clientDropdowns = page.locator('select, [role="combobox"]');
        const clientCount = await clientDropdowns.count();
        console.log(`Found ${clientCount} dropdowns`);

        if (clientCount > 0) {
            try {
                // Force click client dropdown
                await clientDropdowns.first().click({ force: true });
                await page.waitForTimeout(1000);

                // Look for options
                const clientOptions = page.locator('[role="option"], option');
                const optionCount = await clientOptions.count();
                console.log(`Found ${optionCount} client options`);

                if (optionCount > 0) {
                    await clientOptions.first().click({ force: true });
                    console.log('✅ Client selected');
                    await page.waitForTimeout(2000);
                }
            } catch (error) {
                console.log('⚠️ Client selection failed, but continuing...');
            }
        }

        // Step 8: Try to fill task name now
        console.log('📋 Step 8: Try filling task name...');
        try {
            const taskInput = page.locator('input[placeholder*="nombre"], input[name*="name"], input[id*="name"]').first();
            const isEnabled = await taskInput.isEnabled();
            const isVisible = await taskInput.isVisible();

            console.log(`Task input final check - Visible: ${isVisible}, Enabled: ${isEnabled}`);

            if (isEnabled) {
                await taskInput.fill('Nueva Tarea Test Member Workflow', { force: true });
                console.log('✅ Task name filled successfully');
            } else {
                console.log('❌ Task name input still disabled');

                // Take screenshot for debugging
                await page.screenshot({ path: 'nueva-tarea-disabled-input.png', fullPage: true });
                console.log('📸 Screenshot saved for debugging');
            }
        } catch (error) {
            console.log('❌ Error filling task name:', error.message);
        }

        // Step 9: Fill description if possible
        console.log('📝 Step 9: Try filling description...');
        try {
            const descriptionInputs = page.locator('textarea[placeholder*="descripcion"], textarea[name*="description"]');
            const descCount = await descriptionInputs.count();

            if (descCount > 0) {
                await descriptionInputs.first().fill('Test task created through Nueva Tarea workflow');
                console.log('✅ Description filled');
            }
        } catch (error) {
            console.log('⚠️ Description fill failed, continuing...');
        }

        // Step 10: Show current modal state
        console.log('📄 Step 10: Current modal state...');
        const modalContent = await page.locator('[role="dialog"]').textContent();
        console.log('Modal content (first 300 chars):', modalContent.substring(0, 300));

        // Take final screenshot
        await page.screenshot({ path: 'nueva-tarea-robust-final.png', fullPage: true });
        console.log('📸 Final screenshot saved');

        // Keep browser open for inspection
        console.log('🔍 Keeping browser open for 20 seconds for inspection...');
        await page.waitForTimeout(20000);

    } catch (error) {
        console.error('❌ Robust Nueva Tarea test failed:', error.message);
        await page.screenshot({ path: 'nueva-tarea-robust-error.png', fullPage: true });
    }

    await browser.close();
    console.log('✅ Robust Nueva Tarea test completed');
}

testNuevaTareaRobust().catch(console.error);