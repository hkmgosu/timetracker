const { chromium } = require('playwright');

async function testProjectFormValidation() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🚀 FINAL PROJECT FORM VALIDATION TEST');

    // 1. Login as admin
    console.log('1️⃣ ADMIN LOGIN...');
    await page.goto('http://localhost:3000/login');
    await page.fill('input[name="email"]', 'admin@gux.tech');
    await page.fill('input[name="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard');
    console.log('✅ Login successful!');

    // 2. Navigate to projects page
    console.log('2️⃣ NAVIGATING TO PROJECTS...');
    await page.goto('http://localhost:3000/projects');
    await page.waitForLoadState('networkidle');
    console.log('✅ Projects page loaded');

    // 3. Go to new project page
    console.log('3️⃣ OPENING NEW PROJECT FORM...');
    await page.goto('http://localhost:3000/projects/new');
    await page.waitForLoadState('networkidle');

    // Wait for the form to load
    await page.waitForSelector('input[id="project-name"]', { timeout: 10000 });
    console.log('✅ New project form loaded');

    // 4. Test form validation - try submitting empty form
    console.log('4️⃣ TESTING EMPTY FORM SUBMISSION...');

    // Look for the submit button using different selectors
    let submitButton = null;
    try {
      submitButton = await page.locator('button:has-text("Crear Proyecto")').first();
      await submitButton.waitFor({ timeout: 5000 });
      console.log('✅ Found submit button with "Crear Proyecto" text');
    } catch (e) {
      console.log('⚠️ Trying alternative selector for submit button...');
      try {
        submitButton = await page.locator('button[type="submit"]').first();
        await submitButton.waitFor({ timeout: 5000 });
        console.log('✅ Found submit button with type="submit"');
      } catch (e2) {
        submitButton = await page.locator('button').filter({ hasText: 'Crear' }).first();
        await submitButton.waitFor({ timeout: 5000 });
        console.log('✅ Found submit button with "Crear" text');
      }
    }

    // Check if button is initially disabled (should be disabled for empty form)
    const isDisabled = await submitButton.isDisabled();
    console.log(`📋 Submit button disabled status: ${isDisabled}`);

    if (isDisabled) {
      console.log('✅ VALIDATION SUCCESS: Submit button is disabled for empty form');
    } else {
      console.log('❌ VALIDATION ISSUE: Submit button should be disabled for empty form');

      // Try clicking anyway to see validation behavior
      await submitButton.click();
      await page.waitForTimeout(2000);

      // Check for toast notifications or validation messages
      const toast = await page.locator('.sonner-toast').first();
      if (await toast.isVisible()) {
        const toastText = await toast.textContent();
        console.log(`📢 Toast message: ${toastText}`);
      }
    }

    // 5. Fill required fields one by one to test progressive validation
    console.log('5️⃣ TESTING PROGRESSIVE FIELD VALIDATION...');

    // Fill project name
    await page.fill('input[id="project-name"]', 'Test Project Validation');
    console.log('📝 Filled project name');

    // Check button state
    let buttonStateAfterName = await submitButton.isDisabled();
    console.log(`📋 Button disabled after name: ${buttonStateAfterName}`);

    // Fill client - select first available option
    await page.click('select[id="client"], [role="combobox"]');
    await page.waitForTimeout(1000);

    // Try to select first client option
    try {
      await page.click('[role="option"]:first-child, option:first-child');
      console.log('📝 Selected client');
    } catch (e) {
      console.log('⚠️ Could not select client automatically');
    }

    // Fill description
    await page.fill('textarea[id="description"]', 'Test project for validation');
    console.log('📝 Filled description');

    // Fill start date
    await page.fill('input[id="start-date"]', '2025-09-26');
    console.log('📝 Filled start date');

    // Fill hourly rate
    await page.fill('input[id="hourly-rate"]', '50000');
    console.log('📝 Filled hourly rate');

    // Fill client commitment
    await page.fill('textarea[id="client-commitment"]', 'Test commitment description');
    console.log('📝 Filled client commitment');

    // Check final button state
    await page.waitForTimeout(1000);
    let finalButtonState = await submitButton.isDisabled();
    console.log(`📋 Final button disabled state: ${finalButtonState}`);

    if (!finalButtonState) {
      console.log('✅ VALIDATION SUCCESS: Submit button is enabled after filling required fields');

      // Try to submit the form
      console.log('6️⃣ ATTEMPTING FORM SUBMISSION...');
      await submitButton.click();

      // Wait for response
      await page.waitForTimeout(3000);

      // Check for success or error messages
      const toast = await page.locator('.sonner-toast').first();
      if (await toast.isVisible()) {
        const toastText = await toast.textContent();
        console.log(`📢 Submission result: ${toastText}`);

        if (toastText.includes('exitosamente') || toastText.includes('creado')) {
          console.log('✅ FORM SUBMISSION SUCCESS!');
        } else if (toastText.includes('requeridos') || toastText.includes('campos')) {
          console.log('❌ VALIDATION ERROR: Missing required fields');
        } else {
          console.log('⚠️ Unexpected response from form submission');
        }
      } else {
        // Check if we were redirected (success case)
        const currentUrl = page.url();
        if (currentUrl.includes('/projects') && !currentUrl.includes('/new')) {
          console.log('✅ FORM SUBMISSION SUCCESS: Redirected to projects list');
        } else {
          console.log('❌ No visible feedback from form submission');
        }
      }
    } else {
      console.log('❌ VALIDATION ISSUE: Submit button still disabled after filling required fields');
    }

    console.log('✅ TEST COMPLETED');

  } catch (error) {
    console.error('❌ ERROR during validation test:', error.message);
  } finally {
    await browser.close();
  }
}

testProjectFormValidation();