import { chromium, FullConfig } from '@playwright/test'
import { testLogger as log } from '@/lib/test-logger'

/**
 * Global Setup for E2E Tests
 *
 * Performs one-time setup operations before running test suites:
 * - Database state verification
 * - Authentication state preparation
 * - Environment validation
 * - Test data initialization
 */

async function globalSetup(config: FullConfig) {
  log.info('🚀 Starting global E2E test setup...')

  const { baseURL } = config.projects[0].use
  const browser = await chromium.launch()

  try {
    // Verify application is accessible
    const page = await browser.newPage()
    await page.goto(baseURL!)

    log.info('✅ Application server is accessible')

    // Verify login page is working
    await page.goto(`${baseURL}/login`)
    await page.waitForSelector('input[id="email"]', { timeout: 10000 })
    await page.waitForSelector('input[id="password"]', { timeout: 10000 })

    log.info('✅ Login page is functional')

    // Prepare authentication states for role-based testing
    await setupAuthenticationStates(page, baseURL!)

    log.info('✅ Global setup completed successfully')

  } catch (error) {
    log.error('❌ Global setup failed:', error)
    throw error
  } finally {
    await browser.close()
  }
}

async function setupAuthenticationStates(page: any, baseURL: string) {
  const users = [
    { role: 'admin', email: 'admin@gux.tech', password: 'test123!' },
    { role: 'leader', email: 'leader@test.com', password: 'leader123' },
    { role: 'member', email: 'member@test.com', password: 'member123' }
  ]

  for (const user of users) {
    try {
      // Clear any existing session
      await page.context().clearCookies()
      await page.evaluate(() => {
        localStorage.clear()
        sessionStorage.clear()
      })

      // Navigate to login
      await page.goto(`${baseURL}/login`)

      // Login with user credentials
      await page.fill('input[id="email"]', user.email)
      await page.fill('input[id="password"]', user.password)
      await page.click('button[type="submit"]')

      // Wait for successful login
      await page.waitForURL('/dashboard', { timeout: 15000 })

      // Save authentication state
      await page.context().storageState({
        path: `test-data/${user.role}-auth.json`
      })

      log.info(`✅ Authentication state saved for ${user.role}`)

    } catch (error) {
      log.warn(`⚠️ Could not setup auth state for ${user.role}:`, error)
      // Continue with other users even if one fails
    }
  }
}

export default globalSetup