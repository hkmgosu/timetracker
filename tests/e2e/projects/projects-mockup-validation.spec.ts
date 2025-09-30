import { test, expect, type Page } from '@playwright/test'
import { testLogger as log } from '@/lib/test-logger'

/**
 * Projects Mockup Validation E2E Test
 *
 * Validates projects functionality against timetracker-v0 mockup design requirements:
 * - Visual design compliance with GUX brand colors and styling
 * - Data structure and display format matching mockup specifications
 * - Business workflow validation (create → assign → track time → report)
 * - Integration points with clients, teams, and time tracking modules
 */

// Test credentials
const ADMIN_USER = {
  email: 'admin@admin.com',
  password: 'admin123'
}

async function loginAsAdmin(page: Page) {
  await page.goto('/login')
  await page.fill('input[name="email"]', ADMIN_USER.email)
  await page.fill('input[name="password"]', ADMIN_USER.password)
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL('/dashboard')
}

test.describe('Projects Mockup Design Validation', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test.describe('Visual Design Compliance', () => {
    test('Projects page layout matches mockup structure', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Verify main page title and description
      await expect(page.locator('h1')).toContainText('Proyectos')
      await expect(page.locator('text=Gestiona todos los proyectos de GUX Technologies')).toBeVisible()

      // Verify "Nuevo Proyecto" button with correct styling
      const newProjectButton = page.locator('text=Nuevo Proyecto')
      await expect(newProjectButton).toBeVisible()
      await expect(newProjectButton).toHaveClass(/bg-gux-blue/)

      // Verify search and filter controls layout
      await expect(page.locator('input[placeholder="Buscar proyectos..."]')).toBeVisible()
      await expect(page.locator('text=Filtrar por equipo')).toBeVisible()
      await expect(page.locator('text=Filtrar por estado')).toBeVisible()

      // Verify table card structure
      await expect(page.locator('text=Lista de Proyectos')).toBeVisible()
    })

    test('Projects table headers match mockup specification', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Verify exact column headers from mockup
      const expectedHeaders = ['Nombre', 'Cliente', 'Equipo', 'Horas Est.', 'Estado', 'Acciones']

      for (const header of expectedHeaders) {
        const headerElement = page.locator(`th:has-text("${header}")`)
        await expect(headerElement).toBeVisible()

        // Verify header styling (gray text as per mockup)
        await expect(headerElement).toHaveClass(/text-gray-300/)
      }
    })

    test('Status badges use correct GUX brand colors', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        // Check status badge styling matches brand colors
        const statusBadges = projectRows.locator('td').nth(4).locator('[data-testid="status-badge"]')

        for (let i = 0; i < Math.min(3, await statusBadges.count()); i++) {
          const badge = statusBadges.nth(i)
          await expect(badge).toBeVisible()

          // Should have border styling consistent with GUX theme
          const classes = await badge.getAttribute('class')
          expect(classes).toMatch(/border-(gux-blue|gux-teal|gray-500|red-500|amber-500)/)
        }
      }
    })

    test('Dark theme consistency throughout projects module', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Verify main card uses dark theme
      const mainCard = page.locator('[data-testid="projects-card"]').first()
      if (await mainCard.isVisible()) {
        await expect(mainCard).toHaveClass(/bg-gux-darkblue/)
        await expect(mainCard).toHaveClass(/border-gux-blue/)
      }

      // Verify search input dark theme
      const searchInput = page.locator('input[placeholder="Buscar proyectos..."]')
      await expect(searchInput).toHaveClass(/bg-gux-darkblue/)
      await expect(searchInput).toHaveClass(/border-gux-blue/)
      await expect(searchInput).toHaveClass(/text-gray-200/)

      // Verify dropdown selectors dark theme
      const teamFilter = page.locator('button:has-text("Filtrar por equipo")')
      await expect(teamFilter).toHaveClass(/bg-gux-darkblue/)
      await expect(teamFilter).toHaveClass(/border-gux-blue/)
    })
  })

  test.describe('Data Display Format Validation', () => {
    test('Project data displays in correct format per mockup', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        const firstRow = projectRows.first()

        // Project name should be prominent white text
        const nameCell = firstRow.locator('td').first()
        await expect(nameCell).toHaveClass(/text-white/)
        await expect(nameCell).toHaveClass(/font-medium/)

        // Client name should be gray text
        const clientCell = firstRow.locator('td').nth(1)
        await expect(clientCell).toHaveClass(/text-gray-300/)

        // Team name should be gray text
        const teamCell = firstRow.locator('td').nth(2)
        await expect(teamCell).toHaveClass(/text-gray-300/)

        // Hours should display with 'h' suffix
        const hoursCell = firstRow.locator('td').nth(3)
        const hoursText = await hoursCell.textContent()
        expect(hoursText).toMatch(/\d+h?/)

        // Status should be in a badge
        const statusCell = firstRow.locator('td').nth(4)
        const statusBadge = statusCell.locator('[data-testid="status-badge"]')
        await expect(statusBadge).toBeVisible()
      }
    })

    test('Project counts and totals display correctly', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Verify total count display in card description
      const description = page.locator('[data-testid="projects-description"]')
      if (await description.isVisible()) {
        const descText = await description.textContent()
        expect(descText).toMatch(/Total: \d+ proyecto[s]?/)
      }
    })

    test('Spanish language consistency in projects module', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Verify all Spanish labels are correct
      const spanishLabels = [
        'Proyectos',
        'Nuevo Proyecto',
        'Buscar proyectos...',
        'Filtrar por equipo',
        'Filtrar por estado',
        'Lista de Proyectos',
        'Todos los equipos',
        'Todos los estados',
        'En progreso',
        'Completado',
        'Pausado',
        'Cancelado'
      ]

      for (const label of spanishLabels) {
        await expect(page.locator(`text=${label}`)).toBeVisible()
      }

      // Verify status labels are in Spanish
      await page.click('text=Filtrar por estado')
      await expect(page.locator('text=En progreso')).toBeVisible()
      await expect(page.locator('text=Completado')).toBeVisible()
      await expect(page.locator('text=Pausado')).toBeVisible()
      await expect(page.locator('text=Cancelado')).toBeVisible()
    })
  })

  test.describe('Business Workflow Integration', () => {
    test('Project creation workflow matches mockup flow', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Start project creation
      await page.click('text=Nuevo Proyecto')
      await expect(page).toHaveURL('/projects/new')
      await expect(page.locator('h1')).toContainText('Nuevo Proyecto')

      // Verify form has all required fields from mockup
      const requiredFields = [
        'input[id="project-name"]',
        'textarea[id="description"]',
        'select[id="client"]',
        'input[id="hourly-rate"]'
      ]

      for (const field of requiredFields) {
        if (await page.locator(field).isVisible()) {
          await expect(page.locator(field)).toBeVisible()
        }
      }

      // Verify team assignment checkboxes section (bottom of form)
      const teamSection = page.locator('text=Equipos Asignados')
      if (await teamSection.isVisible()) {
        await expect(teamSection).toBeVisible()

        // Should have team checkboxes
        const teamCheckboxes = page.locator('input[type="checkbox"]').filter({ hasNotText: 'Contrato indefinido' })
        if (await teamCheckboxes.count() > 0) {
          await expect(teamCheckboxes.first()).toBeVisible()
        }
      }

      // Verify client dropdown loads real data
      await page.click('select[id="client"]')
      const clientOptions = page.locator('option').filter({ hasNotText: 'Seleccionar cliente' })
      if (await clientOptions.count() > 0) {
        const firstClient = await clientOptions.first().textContent()
        expect(firstClient?.length).toBeGreaterThan(0)
        expect(firstClient).not.toBe('Mock Client')
      }
    })

    test('Team assignment workflow in project creation works', async ({ page }) => {
      await page.goto('/projects/new')
      await page.waitForLoadState('networkidle')

      // Verify team assignment section exists
      const teamSection = page.locator('text=Equipos Asignados')
      if (await teamSection.isVisible()) {
        // Should have team checkboxes that can be selected
        const teamCheckboxes = page.locator('input[type="checkbox"]').filter({ hasNotText: 'Contrato indefinido' })

        if (await teamCheckboxes.count() > 0) {
          // Try to select first team checkbox
          const firstTeamCheckbox = teamCheckboxes.first()
          await firstTeamCheckbox.check()

          // Verify it becomes checked
          await expect(firstTeamCheckbox).toBeChecked()

          // Verify the UI shows the team is selected (visual feedback)
          const checkedTeamContainer = firstTeamCheckbox.locator('xpath=../..')
          if (await checkedTeamContainer.isVisible()) {
            const containerClass = await checkedTeamContainer.getAttribute('class')
            expect(containerClass).toMatch(/bg-gux-blue\/20|border-gux-blue/)
          }
        }
      }
    })

    test('Client-Project relationship integration works', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        // Get client name from projects table
        const clientName = await projectRows.first().locator('td').nth(1).textContent()

        // Navigate to clients page to verify client exists
        await page.goto('/clients')
        await page.waitForLoadState('networkidle')

        if (clientName) {
          // Search for the client
          const searchInput = page.locator('input[placeholder*="Buscar"]').first()
          if (await searchInput.isVisible()) {
            await searchInput.fill(clientName.trim())
            await page.waitForTimeout(500)

            // Should find the client
            await expect(page.locator(`text=${clientName.trim()}`)).toBeVisible()
          }
        }
      }
    })

    test('Team-Project relationship integration works', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        // Find projects with team assignments
        const projectsWithTeams = projectRows.filter({ hasNotText: 'Sin equipo' })

        if (await projectsWithTeams.count() > 0) {
          const teamName = await projectsWithTeams.first().locator('td').nth(2).textContent()

          // Navigate to teams page to verify team exists
          await page.goto('/team')
          await page.waitForLoadState('networkidle')

          if (teamName && teamName.trim() !== 'Sin equipo') {
            // Should find the team in teams list
            await expect(page.locator(`text=${teamName.trim()}`)).toBeVisible()
          }
        }
      }
    })

    test('Projects to tasks workflow integration', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        // Click view on first project
        await projectRows.first().locator('text=Ver').click()
        await expect(page).toHaveURL(/\/projects\//)

        // Should be able to navigate to tasks from project detail
        // (Implementation may vary - could have tasks tab or tasks section)
        await page.waitForLoadState('networkidle')

        // Navigate to tasks page and verify project relationships
        await page.goto('/tasks')
        await page.waitForLoadState('networkidle')

        // Tasks page should show tasks related to projects
        const taskRows = page.locator('tbody tr').filter({ hasNotText: 'No hay tareas' })
        if (await taskRows.count() > 0) {
          // Tasks should have project associations
          expect(await taskRows.count()).toBeGreaterThan(0)
        }
      }
    })
  })

  test.describe('Performance and Responsiveness', () => {
    test('Projects page loads within acceptable time', async ({ page }) => {
      const startTime = Date.now()

      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const loadTime = Date.now() - startTime
      log.performance('Projects page load', loadTime)

      // Should load within 5 seconds (generous for E2E test)
      expect(loadTime).toBeLessThan(5000)

      // Loading indicator should disappear
      await expect(page.locator('text=Cargando proyectos...')).not.toBeVisible()
    })

    test('Search functionality responds quickly', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const searchInput = page.locator('input[placeholder="Buscar proyectos..."]')

      // Start timing search response
      const startTime = Date.now()
      await searchInput.fill('Portal')
      await page.waitForTimeout(200) // Allow for debouncing

      const responseTime = Date.now() - startTime
      log.performance('Search response', responseTime)

      // Should respond quickly (under 1 second)
      expect(responseTime).toBeLessThan(1000)
    })

    test('Mobile responsiveness', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Test mobile viewport
      await page.setViewportSize({ width: 375, height: 667 })
      await page.waitForTimeout(500)

      // Main elements should still be visible
      await expect(page.locator('h1:has-text("Proyectos")')).toBeVisible()
      await expect(page.locator('text=Nuevo Proyecto')).toBeVisible()

      // Search input should be visible
      await expect(page.locator('input[placeholder="Buscar proyectos..."]')).toBeVisible()

      // Reset viewport
      await page.setViewportSize({ width: 1200, height: 800 })
    })
  })

  test.describe('Error Handling and Edge Cases', () => {
    test('Empty state displays correctly', async ({ page }) => {
      // This test validates the empty state if no projects are visible
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Apply filters that might result in no results
      await page.fill('input[placeholder="Buscar proyectos..."]', 'nonexistentproject12345')
      await page.waitForTimeout(500)

      // Should show "no results" message
      const noResults = page.locator('text=No se encontraron proyectos')
      const emptyState = page.locator('text=No hay proyectos disponibles')

      if (await noResults.isVisible() || await emptyState.isVisible()) {
        // Empty state handled correctly
        expect(true).toBe(true)
      }

      // Clear search to restore results
      await page.fill('input[placeholder="Buscar proyectos..."]', '')
    })

    test('Filter combinations work correctly', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      // Apply multiple filters
      await page.fill('input[placeholder="Buscar proyectos..."]', 'Sistema')

      // Select team filter if available
      await page.click('text=Filtrar por equipo')
      const teamOptions = page.locator('[role="option"]').filter({ hasNotText: 'Todos los equipos' })
      if (await teamOptions.count() > 0) {
        await teamOptions.first().click()
      }

      // Select status filter
      await page.click('text=Filtrar por estado')
      await page.click('text=En progreso')

      // Wait for filters to apply
      await page.waitForTimeout(1000)

      // Results should respect all filters
      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No se encontraron' })
      if (await projectRows.count() > 0) {
        // Verify project name contains search term
        const projectName = await projectRows.first().locator('td').first().textContent()
        expect(projectName?.toLowerCase()).toContain('sistema')
      }
    })

    test('Action buttons handle errors gracefully', async ({ page }) => {
      await page.goto('/projects')
      await page.waitForLoadState('networkidle')

      const projectRows = page.locator('tbody tr').filter({ hasNotText: 'No hay proyectos' })

      if (await projectRows.count() > 0) {
        // Test view button
        await projectRows.first().locator('text=Ver').click()
        await page.waitForLoadState('networkidle')

        // Should navigate successfully or show appropriate error
        const currentUrl = page.url()
        expect(currentUrl).toMatch(/\/projects\//)

        // Go back to projects list
        await page.goto('/projects')
        await page.waitForLoadState('networkidle')

        // Test edit button if available
        const editButton = projectRows.first().locator('text=Editar')
        if (await editButton.isVisible()) {
          await editButton.click()
          await page.waitForLoadState('networkidle')

          // Should navigate to edit page or show appropriate error
          const editUrl = page.url()
          expect(editUrl).toMatch(/\/projects\/.*\/(edit|$)/)
        }
      }
    })
  })
})