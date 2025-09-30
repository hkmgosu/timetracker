const { chromium } = require('@playwright/test');

(async () => {
  console.log('🚀 Starting task buttons test...\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Navigate to login page
    console.log('📍 Step 1: Navigating to login page...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    // 2. Login as admin
    console.log('🔐 Step 2: Logging in as admin...');
    await page.fill('input[id="email"]', 'admin@gux.tech');
    await page.fill('input[id="password"]', 'Test123!');
    await page.click('button[type="submit"]');

    // Wait for navigation to complete
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Login successful!\n');

    // 3. Navigate to tasks page
    console.log('📋 Step 3: Navigating to tasks page...');
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('networkidle');

    // Wait for tasks table to load
    await page.waitForSelector('[data-testid="tasks-card"]', { timeout: 10000 });
    console.log('✅ Tasks page loaded!\n');

    // 4. Test View button
    console.log('👁️ Step 4: Testing View button...');
    const viewButton = page.locator('button:has-text("Ver")').first();
    const hasViewButton = await viewButton.count() > 0;

    if (hasViewButton) {
      await viewButton.click();

      // Wait for view modal to open
      await page.waitForSelector('[data-testid="view-task-modal"]', { timeout: 5000 });
      console.log('✅ View modal opened successfully!');

      // Check if modal displays task details
      const modalTitle = await page.textContent('h2:has-text("Detalles de la Tarea")');
      console.log(`   Modal title: ${modalTitle}`);

      // Close modal
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      console.log('✅ View modal closed!\n');
    } else {
      console.log('⚠️ No View button found in tasks table\n');
    }

    // 5. Test Edit button
    console.log('✏️ Step 5: Testing Edit button...');
    const editButton = page.locator('button:has-text("Editar")').first();
    const hasEditButton = await editButton.count() > 0;

    if (hasEditButton) {
      await editButton.click();

      // Wait for edit modal to open
      await page.waitForSelector('[data-testid="edit-task-modal"]', { timeout: 5000 });
      console.log('✅ Edit modal opened successfully!');

      // Check if form fields are present
      const nameField = await page.locator('input[name="nombre"]').count() > 0;
      const descField = await page.locator('textarea[name="descripcion"]').count() > 0;
      console.log(`   Name field present: ${nameField}`);
      console.log(`   Description field present: ${descField}`);

      // Test editing a field
      const nameInput = page.locator('input[name="nombre"]');
      const currentName = await nameInput.inputValue();
      console.log(`   Current task name: ${currentName}`);

      // Close modal without saving
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      console.log('✅ Edit modal closed!\n');
    } else {
      console.log('⚠️ No Edit button found in tasks table\n');
    }

    // 6. Test Delete button
    console.log('🗑️ Step 6: Testing Delete button...');
    const deleteButton = page.locator('button:has-text("Eliminar")').first();
    const hasDeleteButton = await deleteButton.count() > 0;

    if (hasDeleteButton) {
      await deleteButton.click();

      // Wait for delete dialog to open
      await page.waitForSelector('[data-testid="delete-task-dialog"]', { timeout: 5000 });
      console.log('✅ Delete dialog opened successfully!');

      // Check warning message
      const warningText = await page.textContent('text=/Esta acción no se puede deshacer/');
      console.log(`   Warning displayed: ${warningText !== null}`);

      // Cancel deletion
      await page.click('button:has-text("Cancelar")');
      await page.waitForTimeout(500);
      console.log('✅ Delete dialog closed!\n');
    } else {
      console.log('⚠️ No Delete button found in tasks table\n');
    }

    // 7. Summary
    console.log('📊 Test Summary:');
    console.log('================');
    console.log(`✅ Login: Success`);
    console.log(`✅ Tasks page load: Success`);
    console.log(`${hasViewButton ? '✅' : '❌'} View button: ${hasViewButton ? 'Working' : 'Not found'}`);
    console.log(`${hasEditButton ? '✅' : '❌'} Edit button: ${hasEditButton ? 'Working' : 'Not found'}`);
    console.log(`${hasDeleteButton ? '✅' : '❌'} Delete button: ${hasDeleteButton ? 'Working' : 'Not found'}`);

    console.log('\n🎉 Task buttons test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);

    // Take screenshot on error
    await page.screenshot({ path: 'task-buttons-test-error.png', fullPage: true });
    console.log('📸 Screenshot saved as task-buttons-test-error.png');
  } finally {
    await browser.close();
  }
})();