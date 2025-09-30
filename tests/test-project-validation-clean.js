const { chromium } = require('playwright');

async function testProjectValidation() {
  console.log('🚀 CLEAN PROJECT FORM VALIDATION TEST');
  console.log('Testing the fixes for empty required fields validation');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000 // Slower for visibility
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Step 1: Login
    console.log('\n1️⃣ LOGGING IN AS ADMIN...');
    await page.goto('http://localhost:3000/login');
    await page.waitForSelector('input[name="email"]', { timeout: 10000 });

    await page.fill('input[name="email"]', 'admin@gux.tech');
    await page.fill('input[name="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Admin login successful');

    // Step 2: Navigate to new project
    console.log('\n2️⃣ NAVIGATING TO NEW PROJECT...');
    await page.goto('http://localhost:3000/projects/new');
    await page.waitForSelector('input[id="project-name"]', { timeout: 10000 });
    console.log('✅ New project page loaded');

    // Step 3: Test empty form validation
    console.log('\n3️⃣ TESTING EMPTY FORM VALIDATION...');

    // Find submit button
    const submitButton = await page.locator('button:has-text("Crear Proyecto")').first();
    const isDisabledEmpty = await submitButton.isDisabled();

    console.log(`📋 Submit button disabled on empty form: ${isDisabledEmpty}`);
    if (isDisabledEmpty) {
      console.log('✅ VALIDATION SUCCESS: Button properly disabled for empty form');
    } else {
      console.log('❌ VALIDATION ISSUE: Button should be disabled for empty form');
    }

    // Step 4: Fill required fields progressively
    console.log('\n4️⃣ FILLING REQUIRED FIELDS...');

    // Fill project name
    await page.fill('input[id="project-name"]', 'Test Project Validation');
    console.log('📝 Filled: Project name');

    // Select client
    await page.click('[role="combobox"]');
    await page.waitForTimeout(1000);
    await page.click('[role="option"]:first-child');
    console.log('📝 Filled: Client');

    // Fill description
    await page.fill('textarea[id="description"]', 'Test project description for validation');
    console.log('📝 Filled: Description');

    // Fill start date
    await page.fill('input[id="start-date"]', '2025-09-26');
    console.log('📝 Filled: Start date');

    // Fill hourly rate
    await page.fill('input[id="hourly-rate"]', '50000');
    console.log('📝 Filled: Hourly rate');

    // Fill client commitment
    await page.fill('textarea[id="client-commitment"]', 'Test client commitment description');
    console.log('📝 Filled: Client commitment');

    // Step 5: Check final button state
    console.log('\n5️⃣ CHECKING FINAL VALIDATION STATE...');

    await page.waitForTimeout(2000); // Allow validation to update
    const isDisabledFinal = await submitButton.isDisabled();

    console.log(`📋 Submit button disabled after filling required fields: ${isDisabledFinal}`);

    if (!isDisabledFinal) {
      console.log('✅ VALIDATION SUCCESS: Button enabled after filling all required fields');

      // Step 6: Test form submission
      console.log('\n6️⃣ TESTING FORM SUBMISSION...');
      await submitButton.click();

      // Wait for either success redirect or error toast
      try {
        // Check for success redirect
        await page.waitForURL('**/projects', { timeout: 5000 });
        console.log('✅ FORM SUBMISSION SUCCESS: Redirected to projects list');
      } catch (e) {
        // Check for toast notification
        const toast = await page.locator('.sonner-toast').first();
        if (await toast.isVisible()) {
          const toastText = await toast.textContent();
          console.log(`📢 Form submission response: ${toastText}`);
        } else {
          console.log('⚠️ No clear response from form submission');
        }
      }
    } else {
      console.log('❌ VALIDATION ISSUE: Button still disabled after filling all required fields');
    }

    console.log('\n✅ TEST COMPLETED SUCCESSFULLY');

    // Keep browser open for manual inspection
    console.log('Browser will close in 5 seconds...');
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('\n❌ ERROR during test:', error.message);
  } finally {
    await browser.close();
  }
}

testProjectValidation();