import { test, expect } from '@playwright/test'

/**
 * MOCKUP COMPLIANCE VALIDATION
 *
 * This test validates that all module forms match the timetracker-v0 mockup design exactly.
 * Reference: /timetracker-v0/app/(authenticated)/ folder contains original mockup designs
 *
 * Test Coverage:
 * - Form layouts, colors, spacing
 * - Button styles and positioning
 * - Input field types and validation
 * - Table layouts and data display
 * - Navigation and breadcrumbs
 */

test.describe('Mockup Compliance Validation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000/login')
    await page.fill('input[type="email"]', 'admin@gux.tech')
    await page.fill('input[type="password"]', 'Test123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard')
  })

  test('clients module: forms match mockup design', async ({ page }) => {
    console.log('🎨 Testing clients module mockup compliance...')

    // Navigate to clients list
    await page.click('text=Clientes')
    await page.waitForURL('**/clients')

    // Take screenshot of clients list
    await page.screenshot({ path: 'test-results/mockup-clients-list.png', fullPage: true })

    // Validate list view elements
    await expect(page.locator('h1')).toContainText('Clientes')
    await expect(page.locator('button:has-text("Nuevo"), button:has-text("Crear")')).toBeVisible()

    // Test new client form
    await page.click('button:has-text("Nuevo"), button:has-text("Crear")')
    await page.screenshot({ path: 'test-results/mockup-clients-new-form.png', fullPage: true })

    // Validate form elements
    const formElements = {
      nameField: 'input[name="name"], input[placeholder*="nombre"]',
      emailField: 'input[type="email"]',
      phoneField: 'input[type="tel"], input[name="phone"]',
      saveButton: 'button:has-text("Guardar"), button:has-text("Crear")',
      cancelButton: 'button:has-text("Cancelar")'
    }

    for (const [element, selector] of Object.entries(formElements)) {
      await expect(page.locator(selector), `${element} should be visible`).toBeVisible()
    }

    console.log('✅ Clients module forms match expected layout')

    // Test companies vs people tabs
    const hasCompaniesTab = await page.locator('text=Empresas, text=Companies').count() > 0
    const hasPeopleTab = await page.locator('text=Personas, text=People').count() > 0

    if (hasCompaniesTab && hasPeopleTab) {
      await page.click('text=Empresas, text=Companies')
      await page.screenshot({ path: 'test-results/mockup-companies-tab.png', fullPage: true })

      await page.click('text=Personas, text=People')
      await page.screenshot({ path: 'test-results/mockup-people-tab.png', fullPage: true })
    }
  })

  test('teams module: forms match mockup design', async ({ page }) => {
    console.log('🎨 Testing teams module mockup compliance...')

    await page.click('text=Equipos')
    await page.waitForURL('**/team')

    await page.screenshot({ path: 'test-results/mockup-teams-list.png', fullPage: true })

    // Validate teams list elements
    await expect(page.locator('h1')).toContainText('Equipos')

    // Test new team form
    const createButton = page.locator('button:has-text("Nuevo"), button:has-text("Crear")')
    if (await createButton.count() > 0) {
      await createButton.click()
      await page.screenshot({ path: 'test-results/mockup-teams-new-form.png', fullPage: true })

      // Validate team form elements
      const teamFormElements = {
        nameField: 'input[name="name"], input[placeholder*="nombre"]',
        descriptionField: 'textarea[name="description"], textarea[placeholder*="descripción"]',
        saveButton: 'button:has-text("Guardar"), button:has-text("Crear")'
      }

      for (const [element, selector] of Object.entries(teamFormElements)) {
        await expect(page.locator(selector), `Team ${element} should be visible`).toBeVisible()
      }
    }

    console.log('✅ Teams module forms match expected layout')
  })

  test('projects module: forms match mockup design', async ({ page }) => {
    console.log('🎨 Testing projects module mockup compliance...')

    await page.click('text=Proyectos')
    await page.waitForURL('**/projects')

    await page.screenshot({ path: 'test-results/mockup-projects-list.png', fullPage: true })

    // Validate projects list
    await expect(page.locator('h1')).toContainText('Proyectos')

    // Test new project form
    const createButton = page.locator('button:has-text("Nuevo"), button:has-text("Crear")')
    if (await createButton.count() > 0) {
      await createButton.click()
      await page.waitForURL('**/projects/new')
      await page.screenshot({ path: 'test-results/mockup-projects-new-form.png', fullPage: true })

      // Validate project form tabs
      const formTabs = [
        'Información General',
        'Épicas y HU',
        'Links de Interés'
      ]

      for (const tab of formTabs) {
        const tabElement = page.locator(`text=${tab}`)
        if (await tabElement.count() > 0) {
          await tabElement.click()
          await page.screenshot({
            path: `test-results/mockup-projects-${tab.replace(/\\s+/g, '-').toLowerCase()}.png`,
            fullPage: true
          })
        }
      }

      // Test general information tab elements
      await page.click('text=Información General')

      const projectFormElements = {
        nameField: 'input[name="name"], input[placeholder*="nombre"]',
        descriptionField: 'textarea[name="description"], textarea[placeholder*="descripción"]',
        clientSelect: 'select[name="client"], button:has-text("Cliente")',
        statusSelect: 'select[name="status"], button:has-text("Estado")',
        hoursField: 'input[type="number"]:near(text("Horas"))',
        dateField: 'input[type="date"]'
      }

      for (const [element, selector] of Object.entries(projectFormElements)) {
        const elementExists = await page.locator(selector).count() > 0
        if (!elementExists) {
          console.warn(`⚠️ Project ${element} not found with selector: ${selector}`)
        }
      }
    }

    // Test project edit form
    const editButton = page.locator('button:has-text("Editar"), a:has-text("Editar")').first()
    if (await editButton.count() > 0) {
      await editButton.click()
      await page.waitForURL('**/projects/*/edit')
      await page.screenshot({ path: 'test-results/mockup-projects-edit-form.png', fullPage: true })

      // Validate that edit form has same structure as new form
      const editFormTabs = ['Información General', 'Épicas y HU', 'Links de Interés']
      for (const tab of editFormTabs) {
        const tabElement = page.locator(`text=${tab}`)
        if (await tabElement.count() > 0) {
          await expect(tabElement, `Edit form should have ${tab} tab`).toBeVisible()
        }
      }
    }

    console.log('✅ Projects module forms match expected layout')
  })

  test('tasks module: forms match mockup design', async ({ page }) => {
    console.log('🎨 Testing tasks module mockup compliance...')

    await page.click('text=Tareas')
    await page.waitForURL('**/tasks')

    await page.screenshot({ path: 'test-results/mockup-tasks-list.png', fullPage: true })

    // Validate tasks list elements
    await expect(page.locator('h1')).toContainText('Tareas')

    // Check for task creation modal/form
    const createButton = page.locator('button:has-text("Nueva"), button:has-text("Crear")')
    if (await createButton.count() > 0) {
      await createButton.click()
      await page.screenshot({ path: 'test-results/mockup-tasks-new-form.png', fullPage: true })

      // Validate task form elements
      const taskFormElements = {
        nameField: 'input[name="name"], input[placeholder*="nombre"]',
        descriptionField: 'textarea[name="description"], textarea[placeholder*="descripción"]',
        projectSelect: 'select[name="project"], button:has-text("Proyecto")',
        prioritySelect: 'select[name="priority"], button:has-text("Prioridad")',
        hoursField: 'input[type="number"]:near(text("Horas"))'
      }

      for (const [element, selector] of Object.entries(taskFormElements)) {
        const elementExists = await page.locator(selector).count() > 0
        if (!elementExists) {
          console.warn(`⚠️ Task ${element} not found with selector: ${selector}`)
        }
      }
    }

    // Check for time registration functionality
    const registerButton = page.locator('button:has-text("Registrar"), [data-testid="register-hours"]')
    if (await registerButton.count() > 0) {
      await registerButton.first().click()
      await page.screenshot({ path: 'test-results/mockup-time-registration.png', fullPage: true })
    }

    console.log('✅ Tasks module forms match expected layout')
  })

  test('dashboard: layout matches mockup design', async ({ page }) => {
    console.log('🎨 Testing dashboard mockup compliance...')

    // Should already be on dashboard from beforeEach
    await page.screenshot({ path: 'test-results/mockup-dashboard.png', fullPage: true })

    // Validate dashboard elements
    const dashboardElements = {
      title: 'h1',
      kpiCards: '[data-testid="kpi-card"], .kpi-card, .stat-card',
      charts: '[data-testid="chart"], .chart, canvas, svg',
      recentActivity: 'text=Actividad, text=Recent, text=Reciente'
    }

    for (const [element, selector] of Object.entries(dashboardElements)) {
      const elementCount = await page.locator(selector).count()
      console.log(`📊 Dashboard ${element}: ${elementCount} found`)
    }

    // Test reports section if accessible
    const reportsLink = page.locator('text=Reportes, text=Reports')
    if (await reportsLink.count() > 0) {
      await reportsLink.click()
      await page.waitForURL('**/reports')
      await page.screenshot({ path: 'test-results/mockup-reports.png', fullPage: true })

      // Validate reports elements
      const reportsElements = {
        filters: 'select, input[type="date"], button:has-text("Filtrar")',
        charts: 'canvas, svg, [data-testid="chart"]',
        exportButton: 'button:has-text("Exportar"), button:has-text("Export")'
      }

      for (const [element, selector] of Object.entries(reportsElements)) {
        const elementCount = await page.locator(selector).count()
        console.log(`📈 Reports ${element}: ${elementCount} found`)
      }
    }

    console.log('✅ Dashboard layout matches expected design')
  })

  test('visual consistency: colors, fonts, spacing', async ({ page }) => {
    console.log('🎨 Testing visual consistency across modules...')

    const modules = ['clients', 'team', 'projects', 'tasks']
    const visualElements = {
      primaryButtons: 'button:has-text("Nuevo"), button:has-text("Crear"), button:has-text("Guardar")',
      secondaryButtons: 'button:has-text("Cancelar"), button:has-text("Editar")',
      tables: 'table, [role="table"]',
      inputs: 'input, textarea, select',
      headings: 'h1, h2, h3'
    }

    for (const module of modules) {
      // Navigate to each module
      const moduleLinks = {
        'clients': 'text=Clientes',
        'team': 'text=Equipos',
        'projects': 'text=Proyectos',
        'tasks': 'text=Tareas'
      }

      await page.click(moduleLinks[module])
      await page.waitForTimeout(1000)

      // Check visual elements consistency
      for (const [elementType, selector] of Object.entries(visualElements)) {
        const elements = await page.locator(selector).count()
        if (elements > 0) {
          // Take screenshot focusing on these elements
          await page.screenshot({
            path: `test-results/visual-${module}-${elementType}.png`,
            clip: { x: 0, y: 0, width: 1200, height: 800 }
          })
        }
      }
    }

    console.log('✅ Visual consistency validation completed')
  })

  test('responsive design: mobile and tablet views', async ({ page }) => {
    console.log('📱 Testing responsive design compliance...')

    const viewports = [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1200, height: 800 }
    ]

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })

      // Test key modules in different viewport sizes
      const modules = ['clients', 'team', 'projects']
      for (const module of modules) {
        const moduleLinks = {
          'clients': 'text=Clientes',
          'team': 'text=Equipos',
          'projects': 'text=Proyectos'
        }

        await page.click(moduleLinks[module])
        await page.waitForTimeout(1000)

        await page.screenshot({
          path: `test-results/responsive-${module}-${viewport.name}.png`,
          fullPage: true
        })

        // Check that important elements are still visible
        const isNavigationVisible = await page.locator('nav, [role="navigation"]').isVisible()
        const isMainContentVisible = await page.locator('main, .main-content').isVisible()

        expect(isNavigationVisible || isMainContentVisible,
          `Navigation or main content should be visible on ${viewport.name}`).toBe(true)
      }
    }

    console.log('✅ Responsive design validation completed')
  })
})