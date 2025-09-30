import { FullConfig } from '@playwright/test'
import { testLogger as log } from '@/lib/test-logger'
import fs from 'fs'
import path from 'path'

/**
 * Global Teardown for E2E Tests
 *
 * Performs cleanup operations after all test suites complete:
 * - Clean up temporary authentication files
 * - Generate test summary reports
 * - Clean up test artifacts if needed
 * - Log final test results
 */

async function globalTeardown(config: FullConfig) {
  log.info('🧹 Starting global E2E test teardown...')

  try {
    // Clean up authentication state files
    await cleanupAuthFiles()

    // Generate test summary if needed
    await generateTestSummary()

    log.info('✅ Global teardown completed successfully')

  } catch (error) {
    log.error('❌ Global teardown encountered errors:', error)
    // Don't throw - teardown errors shouldn't fail the build
  }
}

async function cleanupAuthFiles() {
  const authFiles = [
    'test-data/admin-auth.json',
    'test-data/leader-auth.json',
    'test-data/member-auth.json'
  ]

  for (const file of authFiles) {
    try {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file)
        log.debug(`🗑️ Cleaned up auth file: ${file}`)
      }
    } catch (error) {
      log.warn(`⚠️ Could not clean up auth file ${file}:`, error)
    }
  }

  // Ensure test-data directory exists for future runs
  if (!fs.existsSync('test-data')) {
    fs.mkdirSync('test-data', { recursive: true })
  }
}

async function generateTestSummary() {
  const resultsFile = 'test-results/results.json'

  if (fs.existsSync(resultsFile)) {
    try {
      const results = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'))

      const summary = {
        total: results.suites?.reduce((acc: number, suite: any) =>
          acc + (suite.specs?.length || 0), 0) || 0,
        passed: results.suites?.reduce((acc: number, suite: any) =>
          acc + (suite.specs?.filter((spec: any) =>
            spec.tests?.every((test: any) => test.results?.some((result: any) =>
              result.status === 'passed'))
          )?.length || 0), 0) || 0,
        duration: results.stats?.duration || 0
      }

      log.info(`📊 Test Summary:`)
      log.info(`   Total Tests: ${summary.total}`)
      log.info(`   Passed: ${summary.passed}`)
      log.info(`   Duration: ${(summary.duration / 1000).toFixed(2)}s`)

      if (summary.passed < summary.total) {
        log.warn(`⚠️ Some tests failed. Check detailed results for analysis.`)
      }

    } catch (error) {
      log.warn('⚠️ Could not parse test results for summary:', error)
    }
  }
}

export default globalTeardown