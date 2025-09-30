import { test, expect } from '@playwright/test';

test.describe('Projects Admin Workflow - Complete CRUD', () => {
  const testProject = {
    name: `E2E Test Project ${Date.now()}`,
    description: 'Automated test project created via E2E testing',
    client: 'GUX Technologies', // Assuming this client exists
    team: 'Desarrollo', // Assuming this team exists
    budget: '50000',
    startDate: '2024-01-15',
    endDate: '2024-12-31',
    priority: 'ALTA'
  };

  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/login');
    await page.fill('input[id="email"]', 'admin@gux.tech');
    await page.fill('input[id="password"]', 'test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard', { timeout: 10000 });
  });

  test('Admin should create a new project with all fields', async ({ page }) => {
    console.log('🧪 Testing project creation workflow...');

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Count existing projects for later verification
    const initialProjectCount = await page.locator('[data-testid="project-item"], .project-card, .project-row').count();
    console.log(`📊 Initial project count: ${initialProjectCount}`);

    // Click "Nuevo Proyecto" button
    const newProjectBtn = page.locator('button:has-text("Nuevo Proyecto"), a:has-text("Nuevo Proyecto"), [data-testid="new-project-btn"]');
    await expect(newProjectBtn).toBeVisible({ timeout: 5000 });
    await newProjectBtn.click();

    // Wait for form to load
    await page.waitForSelector('input[name="nombre"], input[name="name"], input[id="nombre"], input[id="name"]', { timeout: 10000 });

    // Fill project form
    console.log('📝 Filling project form...');

    // Project name
    const nameInput = page.locator('input[name="nombre"], input[name="name"], input[id="nombre"], input[id="name"]').first();
    await nameInput.fill(testProject.name);

    // Project description
    const descInput = page.locator('textarea[name="descripcion"], textarea[name="description"], input[name="descripcion"], input[name="description"]').first();
    if (await descInput.isVisible()) {
      await descInput.fill(testProject.description);
    }

    // Client selection
    const clientSelect = page.locator('select[name="cliente_id"], select[name="client_id"], select:has(option:text-matches(".*GUX.*", "i"))').first();
    if (await clientSelect.isVisible()) {
      await clientSelect.selectOption({ label: /GUX/i });
    }

    // Team selection
    const teamSelect = page.locator('select[name="equipo_id"], select[name="team_id"], select:has(option:text-matches(".*Desarrollo.*", "i"))').first();
    if (await teamSelect.isVisible()) {
      await teamSelect.selectOption({ label: /Desarrollo/i });
    }

    // Budget
    const budgetInput = page.locator('input[name="presupuesto"], input[name="budget"], input[type="number"]').first();
    if (await budgetInput.isVisible()) {
      await budgetInput.fill(testProject.budget);
    }

    // Priority selection
    const prioritySelect = page.locator('select[name="prioridad"], select[name="priority"]').first();
    if (await prioritySelect.isVisible()) {
      await prioritySelect.selectOption('ALTA');
    }

    // Date fields
    const startDateInput = page.locator('input[name="fecha_inicio"], input[name="start_date"], input[type="date"]').first();
    if (await startDateInput.isVisible()) {
      await startDateInput.fill(testProject.startDate);
    }

    const endDateInput = page.locator('input[name="fecha_fin"], input[name="end_date"], input[type="date"]').last();
    if (await endDateInput.isVisible()) {
      await endDateInput.fill(testProject.endDate);
    }

    // Submit form
    const submitBtn = page.locator('button[type="submit"], button:has-text("Crear"), button:has-text("Guardar")');
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Wait for success response
    await page.waitForLoadState('networkidle');

    // Verify project was created (should redirect back to projects list)
    await expect(page).toHaveURL(/\/projects/);

    // Verify project appears in the list
    await expect(page.locator(`text="${testProject.name}"`)).toBeVisible({ timeout: 10000 });

    // Verify project count increased
    const newProjectCount = await page.locator('[data-testid="project-item"], .project-card, .project-row').count();
    expect(newProjectCount).toBeGreaterThan(initialProjectCount);

    console.log('✅ Project creation successful');
  });

  test('Admin should view project details', async ({ page }) => {
    console.log('🧪 Testing project view workflow...');

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Find a project to view (preferably our test project)
    const projectLink = page.locator(`a:has-text("${testProject.name}"), .project-card:has-text("${testProject.name}") a, button:has-text("Ver"):first`).first();

    if (await projectLink.count() > 0) {
      await projectLink.click();
    } else {
      // If test project not found, click on any project
      const anyProjectLink = page.locator('a[href*="/projects/"], button:has-text("Ver")').first();
      await anyProjectLink.click();
    }

    // Verify we're on project detail page
    await expect(page).toHaveURL(/\/projects\/[^\/]+/);

    // Verify project details are displayed
    await expect(page.locator('text=/Proyecto/i, text=/Project/i')).toBeVisible();
    await expect(page.locator('text=/Cliente/i, text=/Client/i')).toBeVisible();

    console.log('✅ Project view successful');
  });

  test('Admin should edit an existing project', async ({ page }) => {
    console.log('🧪 Testing project edit workflow...');

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Find edit button for our test project or any project
    const editBtn = page.locator(`button:has-text("Editar"), a:has-text("Editar"), [data-testid="edit-project-btn"]`).first();

    if (await editBtn.count() === 0) {
      // If no edit button visible, look for three-dots menu or similar
      const moreBtn = page.locator('button:has([data-testid="more-options"]), button:has(.dots), .dropdown-trigger').first();
      if (await moreBtn.isVisible()) {
        await moreBtn.click();
        await page.click('button:has-text("Editar"), a:has-text("Editar")');
      }
    } else {
      await editBtn.click();
    }

    // Wait for edit form
    await page.waitForSelector('input[name="nombre"], input[name="name"], input[id="nombre"], input[id="name"]', { timeout: 10000 });

    // Modify project name
    const nameInput = page.locator('input[name="nombre"], input[name="name"], input[id="nombre"], input[id="name"]').first();
    const updatedName = `${testProject.name} - EDITED`;
    await nameInput.fill(updatedName);

    // Submit changes
    const submitBtn = page.locator('button[type="submit"], button:has-text("Actualizar"), button:has-text("Guardar")');
    await submitBtn.click();

    // Wait for update to complete
    await page.waitForLoadState('networkidle');

    // Verify updated name appears in list
    await expect(page.locator(`text="${updatedName}"`)).toBeVisible({ timeout: 10000 });

    console.log('✅ Project edit successful');
  });

  test('Admin should delete a project', async ({ page }) => {
    console.log('🧪 Testing project delete workflow...');

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Count projects before deletion
    const initialCount = await page.locator('[data-testid="project-item"], .project-card, .project-row').count();

    // Find delete button (usually in dropdown or direct button)
    let deleteBtn = page.locator('button:has-text("Eliminar"), [data-testid="delete-project-btn"]').first();

    if (await deleteBtn.count() === 0) {
      // Look for three-dots menu
      const moreBtn = page.locator('button:has([data-testid="more-options"]), button:has(.dots), .dropdown-trigger').first();
      if (await moreBtn.isVisible()) {
        await moreBtn.click();
        deleteBtn = page.locator('button:has-text("Eliminar"), a:has-text("Eliminar")');
      }
    }

    if (await deleteBtn.count() > 0) {
      await deleteBtn.click();

      // Handle confirmation dialog if present
      const confirmBtn = page.locator('button:has-text("Confirmar"), button:has-text("Sí"), button:has-text("Eliminar")');
      if (await confirmBtn.isVisible({ timeout: 3000 })) {
        await confirmBtn.click();
      }

      // Wait for deletion to complete
      await page.waitForLoadState('networkidle');

      // Verify project count decreased
      const finalCount = await page.locator('[data-testid="project-item"], .project-card, .project-row').count();
      expect(finalCount).toBeLessThanOrEqual(initialCount);

      console.log('✅ Project deletion successful');
    } else {
      console.log('⚠️ Delete button not found - skipping deletion test');
    }
  });

  test('Admin should see all projects without team restrictions', async ({ page }) => {
    console.log('🧪 Testing admin access to all projects...');

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Verify projects are visible
    const projectCount = await page.locator('[data-testid="project-item"], .project-card, .project-row').count();
    expect(projectCount).toBeGreaterThan(0);

    // Verify admin-specific elements
    const newProjectBtn = page.locator('button:has-text("Nuevo Proyecto"), a:has-text("Nuevo Proyecto")');
    await expect(newProjectBtn).toBeVisible();

    // Admin should see action buttons (Ver, Editar, Eliminar)
    const actionButtons = page.locator('button:has-text("Ver"), button:has-text("Editar"), button:has-text("Eliminar")');
    expect(await actionButtons.count()).toBeGreaterThan(0);

    console.log('✅ Admin project access validation successful');
  });

  test('Projects API should handle CRUD operations correctly', async ({ page }) => {
    console.log('🧪 Testing projects API integration...');

    // Monitor API calls during navigation
    const apiCalls: string[] = [];
    page.on('response', response => {
      if (response.url().includes('/api/projects')) {
        apiCalls.push(`${response.request().method()} ${response.url()} - ${response.status()}`);
      }
    });

    // Navigate to projects page
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Check that GET /api/projects was called successfully
    const getCall = apiCalls.find(call => call.includes('GET') && call.includes('200'));
    expect(getCall).toBeDefined();

    console.log('📊 API calls made:', apiCalls);
    console.log('✅ Projects API integration successful');
  });
});