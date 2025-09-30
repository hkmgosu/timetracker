import { test as setup, expect } from '@playwright/test'
import { testLogger as log } from '@/lib/test-logger'

/**
 * Authentication Setup for E2E Tests
 *
 * Creates authenticated browser states for admin user only.
 * Using real database credentials from the working NextAuth system.
 */

const ADMIN_FILE = 'test-data/admin-auth.json'

setup('authenticate as admin', async ({ page }) => {
  log.info('🔐 Setting up admin authentication...')

  // Retry login up to 10 times due to intermittent database connectivity
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      log.info(`Login attempt ${attempt}/10`)

      await page.goto('/login', { waitUntil: 'networkidle' })

      // Wait for form to be ready
      await page.waitForSelector('input#email', { state: 'visible', timeout: 15000 })
      await page.waitForSelector('input#password', { state: 'visible', timeout: 15000 })

      // Clear and fill form (React controlled components)
      await page.click('input#email')
      await page.keyboard.press('Control+KeyA')
      await page.keyboard.type('admin@gux.tech')

      await page.click('input#password')
      await page.keyboard.press('Control+KeyA')
      await page.keyboard.type('Test123!')

      // Submit form and wait for navigation or error
      await page.click('button[type="submit"]')

      // Wait for either success navigation or error message
      try {
        await page.waitForURL('**/dashboard', { timeout: 10000 })
        log.success(`✅ Login successful on attempt ${attempt}`)
        break
      } catch (urlError) {
        // Check if there's an error message on the page
        await page.waitForTimeout(2000) // Wait for error to appear

        const errorElement = page.locator('.text-red-500, .bg-red-500\\/10, [class*="red"]')
        const errorText = await errorElement.textContent().catch(() => 'No visible error message')

        log.error(`❌ Attempt ${attempt} failed. Error: "${errorText}"`)

        if (attempt === 10) {
          throw new Error(`Login failed after ${attempt} attempts. Last error: "${errorText}"`)
        } else {
          // Wait before retrying to allow database connection to recover
          await page.waitForTimeout(3000)
          log.info(`Retrying attempt ${attempt + 1}...`)
          continue
        }
      }
    } catch (error) {
      if (attempt === 10) throw error
      log.info(`❌ Attempt ${attempt} failed with error: ${error.message}`)
      // Wait before retrying to allow database connection to recover
      await page.waitForTimeout(2000)
      continue
    }
  }

  // Verify admin access
  await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible({ timeout: 15000 })

  // Save signed-in state to file
  await page.context().storageState({ path: ADMIN_FILE })

  log.success('✅ Admin authentication state saved')
})