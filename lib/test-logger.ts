/**
 * Test Logger Utility
 *
 * Provides environment-aware logging for E2E tests and development
 * - Logs only in development/test environments
 * - Silent in production/QA to save memory and improve performance
 * - Supports different log levels with proper formatting
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'success'

interface LogConfig {
  enabled: boolean
  level: LogLevel
  prefix: string
  timestamp: boolean
}

class TestLogger {
  private config: LogConfig

  constructor() {
    // Enable logging in development, test environments, and QA
    // Only disable in actual production (when NODE_ENV === 'production' and not QA)
    const isProduction = process.env.NODE_ENV === 'production' &&
                        !process.env.NEXTAUTH_URL?.includes('amplifyapp.com') &&
                        !process.env.IS_QA_ENVIRONMENT

    const isDevelopment = !isProduction

    this.config = {
      enabled: isDevelopment && !process.env.DISABLE_TEST_LOGS,
      level: (process.env.LOG_LEVEL as LogLevel) || 'info',
      prefix: '🧪 [TEST]',
      timestamp: process.env.LOG_TIMESTAMP === 'true'
    }
  }

  private shouldLog(level: LogLevel): boolean {
    if (!this.config.enabled) return false

    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      success: 1,
      warn: 2,
      error: 3
    }

    return levels[level] >= levels[this.config.level]
  }

  private formatMessage(level: LogLevel, message: string): string {
    const timestamp = this.config.timestamp ? new Date().toISOString() : ''
    const levelIcon = {
      info: 'ℹ️',
      warn: '⚠️',
      error: '❌',
      debug: '🔍',
      success: '✅'
    }[level]

    return `${this.config.prefix} ${levelIcon} ${timestamp ? `[${timestamp}] ` : ''}${message}`
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(this.formatMessage('info', message), ...args)
    }
  }

  success(message: string, ...args: any[]): void {
    if (this.shouldLog('success')) {
      console.log(this.formatMessage('success', message), ...args)
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message), ...args)
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message), ...args)
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage('debug', message), ...args)
    }
  }

  // Role-specific logging for projects tests
  roleInfo(role: string, message: string, data?: any): void {
    this.info(`[${role.toUpperCase()}] ${message}`, data ? data : '')
  }

  projectCount(role: string, count: number): void {
    this.info(`Project count for ${role}: ${count}`)
  }

  testStep(step: string): void {
    this.info(`📝 ${step}`)
  }

  apiCall(url: string, method: string = 'GET'): void {
    this.debug(`🌐 API Call: ${method} ${url}`)
  }

  performance(operation: string, timeMs: number): void {
    const emoji = timeMs < 1000 ? '⚡' : timeMs < 3000 ? '⏱️' : '🐌'
    this.info(`${emoji} ${operation}: ${timeMs}ms`)
  }
}

// Singleton instance
export const testLogger = new TestLogger()

// Convenience exports
export const log = testLogger
export default testLogger