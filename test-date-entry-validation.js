const { chromium } = require('playwright');

/**
 * DATE INPUT VALIDATION TEST - Time Entry Form
 * Tests if the date input in time entry form is being saved correctly
 */

(async () => {
  console.log('🗓️ DATE INPUT VALIDATION TEST');
  console.log('============================');
  console.log('Testing date input in time entry form');
  console.log('============================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let timeEntryApiCalled = false;
  let apiRequestBody = null;
  let apiStatus = null;

  // Monitor API calls specifically for time entries
  page.on('response', async response => {
    if (response.url().includes('/api/time-entries') && response.request().method() === 'POST') {
      timeEntryApiCalled = true;
      apiStatus = response.status();

      // Capture the request body to see if date is included
      try {
        const request = response.request();
        apiRequestBody = await request.postData();
        console.log(`🚀 TIME ENTRY API CALLED: Status ${apiStatus}`);
        console.log(`📅 Request body: ${apiRequestBody}`);

        if (apiRequestBody) {
          const parsedBody = JSON.parse(apiRequestBody);
          console.log(`🗓️ Date field in request: ${parsedBody.fecha || 'NOT FOUND'}`);
        }
      } catch (e) {
        console.log('❌ Could not parse request body');
      }

      if (apiStatus === 200 || apiStatus === 201) {
        console.log('✅ Time entry created successfully!');
      } else {
        console.log(`❌ Time entry failed with status: ${apiStatus}`);
      }
    }
  });

  try {
    // Login as member (can register hours)
    console.log('🔐 STEP 1: Member Login');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');
    await page.fill('input[id="email"]', 'member@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Member logged in');

    // Navigate to tasks and open hours registration
    console.log('\n📋 STEP 2: Open Hours Registration Modal');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="tasks-card"]');
    await page.click('button:has-text("Registrar Horas")');
    await page.waitForSelector('[data-testid="hours-registration-modal"]');
    console.log('✅ Hours registration modal opened');

    // Select existing task workflow
    await page.click('button:has-text("Tarea Existente")');
    await page.waitForTimeout(1000);
    console.log('✅ Selected "Tarea Existente" workflow');

    // Quick task selection
    console.log('\n⚡ STEP 3: Quick Task Selection');

    // Select client
    await page.click('button[role="combobox"]:has-text("Seleccionar cliente")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Client selected');

    // Select project
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar proyecto")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Project selected');

    // Select task
    await page.waitForTimeout(1000);
    await page.click('button[role="combobox"]:has-text("Seleccionar tarea")');
    await page.waitForTimeout(1000);
    await page.locator('[role="option"]').first().click();
    console.log('✅ Task selected');

    // Continue to hours form
    await page.click('button:has-text("Continuar")');
    await page.waitForTimeout(1000);
    console.log('✅ Advanced to hours registration form');

    // Fill hours form with specific date
    console.log('\n🗓️ STEP 4: Fill Hours Form with Custom Date');

    // Set a specific date (yesterday)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const testDate = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD format

    await page.fill('input[type="date"]', testDate);
    console.log(`✅ Date set to: ${testDate}`);

    // Set hours
    const hoursInput = page.locator('input[type="number"]');
    if (await hoursInput.count() > 0) {
      await hoursInput.fill('2.5');
      console.log('✅ Hours set to: 2.5');
    }

    // Select activity type
    const activityButtons = page.locator('.grid button').first();
    if (await activityButtons.count() > 0) {
      await activityButtons.click();
      console.log('✅ Activity type selected');
    }

    // Add description
    const descTextarea = page.locator('textarea').first();
    if (await descTextarea.count() > 0) {
      await descTextarea.fill(`Date validation test - ${new Date().toLocaleString()}`);
      console.log('✅ Description added');
    }

    // Submit the form
    console.log('\n🚀 STEP 5: Submit Hours with Date');
    console.log(`Expected date in API: ${testDate}`);

    await page.click('button:has-text("Registrar Horas")');
    await page.waitForTimeout(3000); // Wait for API call

  } catch (error) {
    console.error(`❌ Test Error: ${error.message}`);
  } finally {
    // Results validation
    console.log('\n🎯 DATE VALIDATION RESULTS');
    console.log('==========================');
    console.log(`🚀 Time Entry API Called: ${timeEntryApiCalled ? '✅ YES' : '❌ NO'}`);
    console.log(`📊 API Status: ${apiStatus || 'Not called'}`);

    if (apiRequestBody) {
      try {
        const parsedBody = JSON.parse(apiRequestBody);
        const dateInRequest = parsedBody.fecha;
        console.log(`🗓️ Date in API Request: ${dateInRequest || 'NOT FOUND'}`);

        if (dateInRequest) {
          console.log('✅ SUCCESS: Date field is being sent to API');
          console.log(`📅 Date format: ${dateInRequest} (${typeof dateInRequest})`);
        } else {
          console.log('❌ FAIL: Date field missing from API request');
        }
      } catch (e) {
        console.log('❌ Could not parse API request body');
      }
    } else {
      console.log('⚠️ WARNING: No API request body captured');
    }

    console.log('==========================\n');

    await page.screenshot({ path: 'date-validation-test.png', fullPage: true });
    console.log('📸 Screenshot: date-validation-test.png');

    await page.waitForTimeout(3000);
    await browser.close();
  }
})();