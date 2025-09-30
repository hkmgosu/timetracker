import { defineConfig, devices } from '@playwright/test'

/**
 * Enhanced Playwright Configuration for Cross-Browser Testing
 *
 * Comprehensive testing across multiple browsers, devices, and scenarios:
 * - Desktop browsers: Chrome, Firefox, Safari, Edge
 * - Mobile devices: iOS Safari, Android Chrome
 * - Performance testing: Network conditions, viewport sizes
 * - Authentication: Session persistence, role-based testing
 *
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests/e2e',

  /* Global test settings */
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1, // Retry once locally for flaky tests
  workers: process.env.CI ? 2 : undefined, // Increase CI workers for better performance
  timeout: 30 * 1000, // 30 second timeout for individual tests
  expect: {
    timeout: 10 * 1000, // 10 second timeout for expect assertions
  },

  /* Enhanced reporting */
  reporter: [
    ['html', { open: 'never' }], // HTML report for detailed analysis
    ['json', { outputFile: 'test-results/results.json' }], // JSON for CI integration
    ['list'], // Console output for real-time feedback
    ...(process.env.CI ? [['github']] : []), // GitHub Actions integration
  ],

  /* Global test configuration */
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000',

    /* Enhanced debugging and tracing */
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    /* Performance and reliability settings */
    actionTimeout: 15 * 1000, // 15 seconds for actions
    navigationTimeout: 30 * 1000, // 30 seconds for page navigation

    /* Authentication and session settings */
    storageState: undefined, // Clean state for each test

    /* Locale and timezone for consistent testing */
    locale: 'es-ES', // Spanish locale for UI consistency
    timezoneId: 'America/Santiago', // Chile timezone
  },

  /* Cross-browser testing projects */
  projects: [
    /* Desktop Browsers - Primary Testing */
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 720 },
      },
    },

    /* Branded Browsers - Real-world Testing */
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: 'edge',
      use: {
        ...devices['Desktop Edge'],
        channel: 'msedge',
        viewport: { width: 1280, height: 720 },
      },
    },

    /* Mobile Devices - Responsive Testing */
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 393, height: 851 },
      },
    },
    {
      name: 'mobile-safari',
      use: {
        ...devices['iPhone 12'],
        viewport: { width: 390, height: 844 },
      },
    },

    /* Tablet Testing */
    {
      name: 'tablet-chrome',
      use: {
        ...devices['iPad Pro'],
        viewport: { width: 1024, height: 1366 },
      },
    },

    /* Large Desktop Screens */
    {
      name: 'desktop-large',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },

    /* Performance Testing - Slow Network */
    {
      name: 'slow-network',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        launchOptions: {
          args: ['--enable-features=NetworkService'],
        },
      },
    },

    /* Authentication Testing Projects */
    {
      name: 'auth-admin',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'test-data/admin-auth.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'auth-leader',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'test-data/leader-auth.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'auth-member',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'test-data/member-auth.json',
      },
      dependencies: ['setup'],
    },

    /* Setup project for authentication */
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  /* Development server configuration */
  webServer: {
    command: 'NEXTAUTH_URL=http://localhost:3000 npm run dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000, // 2 minutes for server startup
    stdout: 'pipe',
    stderr: 'pipe',
  },

  /* Test output and artifacts */
  outputDir: 'test-results/',

  /* Global test setup and teardown */
  globalSetup: require.resolve('./tests/global-setup.ts'),
  globalTeardown: require.resolve('./tests/global-teardown.ts'),
})