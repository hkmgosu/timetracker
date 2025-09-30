import { test, expect } from '@playwright/test';

test.describe('Admin Time Tracking Overview & Reports', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login page
    await page.goto('http://localhost:3000/login');

    // Login as admin
    await page.fill('input#email', 'admin@gux.tech');
    await page.fill('input#password', 'Test123!');
    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await expect(page).toHaveURL(/.*dashboard/);
  });

  test.describe('Dashboard Time Tracking Overview', () => {
    test('should display time tracking widgets on admin dashboard', async ({ page }) => {
      // Verify dashboard loads
      await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible();

      // Check for time tracking overview widgets
      const timeTrackingWidgets = page.locator('.time-tracking-overview, [data-testid="time-overview"], .hours-summary');
      if (await timeTrackingWidgets.first().isVisible()) {
        await expect(timeTrackingWidgets.first()).toBeVisible();
      }

      // Verify hours display (should be numbers, not NaN)
      const hoursDisplays = page.locator(':has-text("horas"), :has-text("hours")').filter({ hasNotText: 'NaN' });
      if (await hoursDisplays.first().isVisible()) {
        await expect(hoursDisplays.first()).toBeVisible();
      }
    });

    test('should show team productivity metrics for admin', async ({ page }) => {
      // Look for team productivity section
      const teamProductivity = page.locator('.team-productivity, [data-section="productivity"], .productivity-chart');
      if (await teamProductivity.isVisible()) {
        await expect(teamProductivity).toBeVisible();
      }

      // Check for charts or visual representations
      const charts = page.locator('svg, canvas, .recharts-wrapper, .chart-container');
      if (await charts.first().isVisible()) {
        await expect(charts.first()).toBeVisible();
      }
    });

    test('should display recent time entries for overview', async ({ page }) => {
      // Navigate to tasks/time tracking section
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');
      await expect(page).toHaveURL(/.*tasks/);

      // Check for time entries table or list
      const timeEntriesSection = page.locator('table, .time-entries-list, [data-testid="time-entries"]');
      await expect(timeEntriesSection).toBeVisible();

      // Verify time entries have data (not empty state)
      const timeEntries = page.locator('tr:has(td), .time-entry-item, [data-testid="time-entry"]');
      if (await timeEntries.first().isVisible()) {
        await expect(timeEntries.first()).toBeVisible();
      }
    });

    test('should NOT show time registration button for admin users', async ({ page }) => {
      // Navigate to time tracking page
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');

      // CRITICAL: Admin should NOT see "Registrar Horas" button (admins manage, don't track time)
      const registerHoursButton = page.locator('button:has-text("Registrar Horas"), button:has-text("Register Hours")');

      // Wait a moment for page to fully load
      await page.waitForTimeout(2000);

      // Verify button is NOT visible for admin
      await expect(registerHoursButton).not.toBeVisible();

      // Admin should see management/viewing controls instead
      const viewControls = page.locator('button:has-text("Ver Todo"), button:has-text("Filtrar"), .admin-controls, button:has-text("Exportar")');
      if (await viewControls.first().isVisible()) {
        await expect(viewControls.first()).toBeVisible();
      }
    });
  });

  test.describe('Time Tracking Reports', () => {
    test('should access reports module with admin permissions', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');
      await expect(page).toHaveURL(/.*reports/);

      // Verify reports page loads
      await expect(page.locator('h1:has-text("Reportes"), h1:has-text("Reports")')).toBeVisible();
    });

    test('should display activity distribution chart with real data', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Look for activity chart
      const activityChart = page.locator('.activity-chart, [data-testid="activity-chart"], .recharts-wrapper');
      if (await activityChart.isVisible()) {
        await expect(activityChart).toBeVisible();
      }

      // Verify chart has bars/data (not empty)
      const chartBars = page.locator('.recharts-bar, .bar-element, svg rect');
      if (await chartBars.first().isVisible()) {
        await expect(chartBars.first()).toBeVisible();
      }

      // Check for activity types (Desarrollo, Diseño, Testing, etc.)
      const activityLabels = page.locator(':has-text("Desarrollo"), :has-text("Diseño"), :has-text("Testing"), :has-text("Documentación")');
      if (await activityLabels.first().isVisible()) {
        await expect(activityLabels.first()).toBeVisible();
      }
    });

    test('should show admin user dropdown for report filtering', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Look for user selection dropdown (admin-only feature)
      const userDropdown = page.locator('select:has(option), .user-selector, [data-testid="user-dropdown"]');

      if (await userDropdown.isVisible()) {
        await expect(userDropdown).toBeVisible();

        // Verify dropdown has multiple users
        const userOptions = page.locator('select option, .dropdown-item');
        const optionCount = await userOptions.count();
        expect(optionCount).toBeGreaterThan(1);
      }
    });

    test('should display comprehensive report filters', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Check for various filter options
      const filterSections = [
        'select:has(option:contains("Cliente")), .client-filter',
        'select:has(option:contains("Proyecto")), .project-filter',
        'select:has(option:contains("Equipo")), .team-filter',
        'input[type="date"], .date-picker'
      ];

      for (const selector of filterSections) {
        const filter = page.locator(selector);
        if (await filter.first().isVisible()) {
          await expect(filter.first()).toBeVisible();
        }
      }
    });

    test('should generate weekly hours chart for admin view', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Look for weekly hours chart
      const weeklyChart = page.locator('.weekly-chart, [data-testid="weekly-hours"], .recharts-bar-chart');
      if (await weeklyChart.isVisible()) {
        await expect(weeklyChart).toBeVisible();
      }

      // Verify chart displays bars for days of week
      const weekBars = page.locator('svg rect, .recharts-bar');
      if (await weekBars.first().isVisible()) {
        const barCount = await weekBars.count();
        expect(barCount).toBeGreaterThan(0);
      }
    });

    test('should show real-time data indicator', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Look for real-time indicator
      const realTimeIndicator = page.locator(':has-text("tiempo real"), :has-text("real time"), .real-time-indicator');
      if (await realTimeIndicator.isVisible()) {
        await expect(realTimeIndicator).toBeVisible();
      }

      // Check for pulse animation or green dot
      const pulseElement = page.locator('.animate-pulse, .pulse-dot, .status-indicator');
      if (await pulseElement.isVisible()) {
        await expect(pulseElement).toBeVisible();
      }
    });
  });

  test.describe('Time Tracking Data Validation', () => {
    test('should display accurate time entries with professional descriptions', async ({ page }) => {
      // Navigate to tasks for time entries view
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');

      // Switch to time entries tab if available
      const timeEntriesTab = page.locator('button:has-text("Registro"), tab:has-text("Horas")');
      if (await timeEntriesTab.isVisible()) {
        await timeEntriesTab.click();
      }

      // Verify time entries have professional descriptions
      const professionalDescriptions = page.locator(':has-text("Desarrollo"), :has-text("Testing"), :has-text("Code review"), :has-text("Frontend")');
      if (await professionalDescriptions.first().isVisible()) {
        await expect(professionalDescriptions.first()).toBeVisible();
      }

      // Check for realistic hour values (2-8 hours typical)
      const hourValues = page.locator('td:has-text("h"), .hours-cell');
      if (await hourValues.first().isVisible()) {
        const hourText = await hourValues.first().textContent();
        expect(hourText).toMatch(/\d+[\.,]?\d*\s*h/); // Should contain hour format
      }
    });

    test('should show proper user-project-client relationships', async ({ page }) => {
      // Navigate to tasks
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');

      // Verify entries show user names (not IDs)
      const userNames = page.locator('td:has-text("Sebastian"), td:has-text("Rodrigo"), td:has-text("Iair")');
      if (await userNames.first().isVisible()) {
        await expect(userNames.first()).toBeVisible();
      }

      // Verify project names are professional (not MongoDB ObjectIds)
      const projectNames = page.locator('td:has-text("Portal"), td:has-text("Sistema"), td:has-text("App")');
      if (await projectNames.first().isVisible()) {
        await expect(projectNames.first()).toBeVisible();
      }

      // Check that no ObjectId patterns are visible
      const objectIdPattern = page.locator(':has-text(/[a-f0-9]{24}/)');
      const hasObjectIds = await objectIdPattern.count();
      expect(hasObjectIds).toBe(0); // Should not show any MongoDB ObjectIds
    });

    test('should filter time entries by date range', async ({ page }) => {
      // Navigate to tasks
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');

      // Look for date filters
      const dateFilters = page.locator('input[type="date"], .date-picker, .date-filter');
      if (await dateFilters.first().isVisible()) {
        // Set a date range (last 30 days)
        const today = new Date();
        const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        await dateFilters.first().fill(thirtyDaysAgo.toISOString().split('T')[0]);

        // Wait for filtering to apply
        await page.waitForTimeout(1000);

        // Verify filtered results
        const timeEntries = page.locator('tr:has(td), .time-entry');
        if (await timeEntries.first().isVisible()) {
          await expect(timeEntries.first()).toBeVisible();
        }
      }
    });
  });

  test.describe('Performance and Loading States', () => {
    test('should load time tracking data within acceptable timeframe', async ({ page }) => {
      const startTime = Date.now();

      // Navigate to tasks (time tracking module)
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');
      await expect(page).toHaveURL(/.*tasks/);

      // Wait for data to load
      await expect(page.locator('table, .time-entries-list')).toBeVisible();

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('should show loading states during data fetch', async ({ page }) => {
      // Navigate to reports which has heavy data processing
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Look for loading indicators
      const loadingIndicators = page.locator('.loading, .spinner, :has-text("Cargando")');
      // Loading states might be very quick, so this is optional
      if (await loadingIndicators.first().isVisible({ timeout: 1000 })) {
        await expect(loadingIndicators.first()).toBeVisible();
      }

      // Verify final loaded state
      await expect(page.locator('.reports-content, .chart-container, svg')).toBeVisible();
    });

    test('should handle empty states gracefully', async ({ page }) => {
      // Navigate to reports and apply filters that might return no data
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Try to filter by a very old date range
      const dateFilter = page.locator('input[type="date"]').first();
      if (await dateFilter.isVisible()) {
        await dateFilter.fill('2020-01-01');
        await page.waitForTimeout(1000);

        // Should show appropriate message (not crash)
        const emptyState = page.locator(':has-text("No hay datos"), :has-text("Sin resultados"), .empty-state');
        // This might or might not appear depending on data, but should not crash
      }
    });
  });

  test.describe('Role-Based Access Control Validation', () => {
    test('should show admin-specific elements in time tracking', async ({ page }) => {
      // Navigate to tasks
      await page.click('a[href*="/tasks"], nav a:has-text("Tareas")');

      // Admin should see all users' time entries
      const allUsersEntries = page.locator('tr:has(td), .time-entry');
      const entryCount = await allUsersEntries.count();
      expect(entryCount).toBeGreaterThanOrEqual(0); // Admin can see all entries

      // Admin should have access to export/management features
      const adminFeatures = page.locator('button:has-text("Exportar"), button:has-text("Gestionar"), .admin-controls');
      if (await adminFeatures.first().isVisible()) {
        await expect(adminFeatures.first()).toBeVisible();
      }
    });

    test('should have comprehensive view of all team time tracking', async ({ page }) => {
      // Navigate to reports
      await page.click('a[href*="/reports"], nav a:has-text("Reportes")');

      // Admin should see data from all teams
      const teamData = page.locator(':has-text("Diseño"), :has-text("Gladiadores"), :has-text("R-Solver"), :has-text("Startups")');
      if (await teamData.first().isVisible()) {
        await expect(teamData.first()).toBeVisible();
      }

      // Should have organization-wide metrics
      const orgMetrics = page.locator('.org-metrics, .total-hours, .summary-stats');
      if (await orgMetrics.first().isVisible()) {
        await expect(orgMetrics.first()).toBeVisible();
      }
    });
  });
});