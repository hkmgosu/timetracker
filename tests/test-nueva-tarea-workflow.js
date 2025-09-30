const { chromium } = require('playwright');

async function testNuevaTareaWorkflow() {
    console.log('🎯 Testing "Nueva Tarea" workflow specifically...');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 1500,
    });

    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    // Listen to API calls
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
        }
    });

    try {
        // Step 1: Login as member
        console.log('🔐 Step 1: Login as member@gux.tech...');
        await page.goto('http://localhost:3000/login');
        await page.waitForSelector('input[type="email"]');

        await page.fill('input[type="email"]', 'member@gux.tech');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard');
        console.log('✅ Login successful');

        // Step 2: Go to tasks page
        console.log('📋 Step 2: Navigate to tasks page...');
        await page.goto('http://localhost:3000/tasks');
        await page.waitForSelector('h1');
        await page.waitForTimeout(2000);

        // Step 3: Click "Registrar Horas" (ignoring context loading errors)
        console.log('🎯 Step 3: Click "Registrar Horas" button...');
        const registerButton = page.locator('button:has-text("Registrar Horas")');
        await registerButton.waitFor({ timeout: 10000 });
        await registerButton.click();
        console.log('✅ "Registrar Horas" button clicked');

        // Step 4: Wait for modal to appear
        console.log('⏳ Step 4: Wait for modal...');
        await page.waitForSelector('[role="dialog"]', { timeout: 10000 });
        console.log('✅ Modal appeared');

        // Step 5: Look specifically for "Nueva Tarea" option
        console.log('🔍 Step 5: Look for "Nueva Tarea" option...');
        await page.waitForTimeout(2000); // Let modal stabilize

        // Try multiple selectors for "Nueva Tarea"
        const nuevaTareaSelectors = [
            'button:has-text("Nueva Tarea")',
            'div:has-text("Nueva Tarea")',
            '[role="button"]:has-text("Nueva Tarea")',
            'text=Nueva Tarea',
            '*:has-text("Crear Nueva Tarea")',
            '*:has-text("Crea una nueva tarea")'
        ];

        let nuevaTareaFound = false;
        for (const selector of nuevaTareaSelectors) {
            const count = await page.locator(selector).count();
            if (count > 0) {
                console.log(`✅ Found "Nueva Tarea" with selector: ${selector} (${count} elements)`);
                nuevaTareaFound = true;

                // Try to click it
                try {
                    const element = page.locator(selector).first();
                    await element.click({ timeout: 5000 });
                    console.log('✅ Successfully clicked "Nueva Tarea"');
                    break;
                } catch (clickError) {
                    console.log(`⚠️ Could not click with selector ${selector}:`, clickError.message);
                    continue;
                }
            }
        }

        if (!nuevaTareaFound) {
            console.log('❌ "Nueva Tarea" option not found - taking screenshot for investigation');
            await page.screenshot({ path: 'nueva-tarea-not-found.png', fullPage: true });

            // Show all text content in the modal
            const modalText = await page.locator('[role="dialog"]').textContent();
            console.log('📄 Modal content:', modalText);
        }

        // Step 6: If Nueva Tarea was clicked, look for form fields
        if (nuevaTareaFound) {
            console.log('📝 Step 6: Looking for task creation form...');
            await page.waitForTimeout(3000);

            // Look for form elements that would appear in "Nueva Tarea" workflow
            const formElements = [
                'input[placeholder*="nombre"]',
                'textarea[placeholder*="descripcion"]',
                'input[type="number"]',
                'select',
                '[role="combobox"]'
            ];

            let formElementsFound = 0;
            for (const selector of formElements) {
                const count = await page.locator(selector).count();
                if (count > 0) {
                    console.log(`✅ Found form element: ${selector} (${count} elements)`);
                    formElementsFound += count;
                }
            }

            console.log(`📊 Total form elements found: ${formElementsFound}`);

            if (formElementsFound > 0) {
                console.log('🎉 SUCCESS: "Nueva Tarea" workflow is accessible!');
                console.log('✅ Task creation form is available');
            } else {
                console.log('⚠️ "Nueva Tarea" was clicked but no form elements found');
            }
        }

        // Step 7: Take screenshot of final state
        await page.screenshot({ path: 'nueva-tarea-workflow-test.png', fullPage: true });
        console.log('📸 Screenshot saved: nueva-tarea-workflow-test.png');

        // Keep browser open for inspection
        console.log('🔍 Keeping browser open for 15 seconds for inspection...');
        await page.waitForTimeout(15000);

    } catch (error) {
        console.error('❌ Nueva Tarea workflow test failed:', error.message);
        await page.screenshot({ path: 'nueva-tarea-error.png', fullPage: true });
    }

    await browser.close();
    console.log('✅ Nueva Tarea workflow test completed');
}

testNuevaTareaWorkflow().catch(console.error);