#!/usr/bin/env node

/**
 * Pre-deployment authentication test script
 * Prevents "20 deploy fix" cycles by catching auth issues early
 */

const { spawn } = require('child_process');

console.log('🔐 PRE-DEPLOYMENT AUTHENTICATION TESTS');
console.log('=====================================');

async function runTest(command, description) {
  console.log(`\n🧪 ${description}...`);

  return new Promise((resolve, reject) => {
    const child = spawn('npx', command.split(' ').slice(1), {
      stdio: 'inherit',
      shell: true
    });

    child.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${description} PASSED`);
        resolve();
      } else {
        console.log(`❌ ${description} FAILED`);
        reject(new Error(`${description} failed with code ${code}`));
      }
    });
  });
}

async function runAuthTests() {
  try {
    console.log('🚀 Starting authentication test suite...\n');

    // Run comprehensive auth tests
    await runTest(
      'npx playwright test tests/e2e/auth-comprehensive.spec.ts',
      'Comprehensive Authentication Tests'
    );

    // Run simple login test
    await runTest(
      'npx playwright test tests/e2e/simple-login-test.spec.ts',
      'Simple Login Visual Test'
    );

    console.log('\n🎉 ALL AUTHENTICATION TESTS PASSED!');
    console.log('✅ Safe to deploy - authentication is working correctly');
    console.log('\n📋 Tests covered:');
    console.log('  ✓ Correct credentials login');
    console.log('  ✓ Session persistence (F5 refresh)');
    console.log('  ✓ Incorrect password handling');
    console.log('  ✓ Session API response');
    console.log('  ✓ Protected route access');
    console.log('  ✓ Multi-tab session sharing');
    console.log('  ✓ Password case sensitivity');
    console.log('  ✓ Visual login flow');

  } catch (error) {
    console.log('\n💥 AUTHENTICATION TESTS FAILED!');
    console.log('❌ DO NOT DEPLOY - Fix authentication issues first');
    console.log(`\nError: ${error.message}`);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  runAuthTests();
}

module.exports = { runAuthTests };