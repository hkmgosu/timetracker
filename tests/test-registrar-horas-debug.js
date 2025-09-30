const { chromium } = require('playwright');

async function debugRegistrarHoras() {
    console.log('🔍 DEBUG: Testing Registrar Horas modal freezing issue...');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 1000, // Slow down actions for better debugging
    });

    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    // Enhanced logging for all interactions
    page.on('console', msg => {
        if (msg.text().includes('🔍') || msg.text().includes('TimeEntries') || msg.text().includes('Creating task')) {
            console.log('📄 PAGE:', msg.text());
        }
    });

    page.on('request', request => {
        if (request.url().includes('/api/')) {
            console.log(`🌐 ${request.method()} ${request.url().split('/api/')[1]} - API CALL`);
        }
    });

    page.on('response', response => {
        if (response.url().includes('/api/') && response.status() !== 200) {
            console.log(`❌ API Error: ${response.status()} ${response.url()}`);
        }
    });

    try {
        // Step 1: Login as member
        console.log('🔐 Step 1: Logging in as member@gux.tech...');
        await page.goto('http://localhost:3000/login');
        await page.waitForSelector('input[type="email"]');

        await page.fill('input[type="email"]', 'member@gux.tech');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard');
        console.log('✅ Login successful');

        // Step 2: Navigate to tasks page
        console.log('📋 Step 2: Navigating to tasks page...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForSelector('h1');
        await page.waitForTimeout(3000); // Wait for data loading

        // Step 3: Look for "Registrar Horas" button
        console.log('🔍 Step 3: Looking for "Registrar Horas" button...');
        const registerButtons = await page.locator('button:has-text("Registrar Horas")').count();
        console.log(`📊 Found ${registerButtons} "Registrar Horas" buttons`);

        if (registerButtons === 0) {
            console.log('❌ No "Registrar Horas" buttons found - this could be the issue');
            await page.screenshot({ path: 'debug-no-register-buttons.png', fullPage: true });
            return;
        }

        // Step 4: Click the "Registrar Horas" button
        console.log('🎯 Step 4: Clicking "Registrar Horas" button...');
        await page.click('button:has-text("Registrar Horas")');

        // Wait for modal to appear
        console.log('⏳ Waiting for modal to appear...');
        await page.waitForSelector('[role="dialog"]', { timeout: 10000 });
        console.log('✅ Modal appeared');

        // Step 5: Look for the specific content mentioned by user
        console.log('🔍 Step 5: Looking for "Selecciona cómo deseas registrar tus horas de trabajo"...');
        const modalContent = await page.textContent('[role="dialog"]');
        console.log('📄 Modal content preview:', modalContent.substring(0, 200) + '...');

        if (modalContent.includes('Selecciona cómo deseas registrar tus horas de trabajo')) {
            console.log('✅ Found the expected text in modal');
        } else {
            console.log('❌ Expected text not found in modal');
        }

        // Step 6: Look for "Nueva Tarea" option
        console.log('🔍 Step 6: Looking for "Nueva Tarea" option...');
        const nuevaTareaButtons = await page.locator('button:has-text("Nueva Tarea"), div:has-text("Nueva Tarea")').count();
        console.log(`📊 Found ${nuevaTareaButtons} "Nueva Tarea" options`);

        if (nuevaTareaButtons > 0) {
            console.log('🎯 Attempting to click "Nueva Tarea"...');
            const nuevaTareaElement = page.locator('button:has-text("Nueva Tarea"), div:has-text("Nueva Tarea")').first();

            // Check if element is visible and clickable
            const isVisible = await nuevaTareaElement.isVisible();
            const isEnabled = await nuevaTareaElement.isEnabled();
            console.log(`📊 Nueva Tarea - Visible: ${isVisible}, Enabled: ${isEnabled}`);

            if (isVisible && isEnabled) {
                await nuevaTareaElement.click();
                console.log('✅ "Nueva Tarea" clicked successfully');

                // Wait for form to appear
                await page.waitForTimeout(2000);
                console.log('⏳ Waiting for form to load...');

                // Look for form elements
                const formElements = await page.locator('input, select, textarea').count();
                console.log(`📊 Found ${formElements} form elements`);

            } else {
                console.log('❌ "Nueva Tarea" element not clickable');
            }
        } else {
            console.log('❌ No "Nueva Tarea" options found');
        }

        // Step 7: Take screenshot of current state
        await page.screenshot({ path: 'debug-registrar-horas-state.png', fullPage: true });
        console.log('📸 Screenshot saved: debug-registrar-horas-state.png');

        // Keep browser open for manual inspection
        console.log('🔍 Keeping browser open for 30 seconds for manual inspection...');
        await page.waitForTimeout(30000);

    } catch (error) {
        console.error('❌ Debug test failed:', error.message);
        await page.screenshot({ path: 'debug-error.png', fullPage: true });
    }

    await browser.close();
    console.log('✅ Debug test completed');
}

debugRegistrarHoras().catch(console.error);