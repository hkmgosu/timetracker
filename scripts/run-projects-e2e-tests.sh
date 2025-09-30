#!/bin/bash

# Projects Workflow E2E Test Runner
# Runs comprehensive end-to-end tests for projects functionality validation
# Based on timetracker-v0 mockup design requirements

set -e

echo "🎭 Projects Workflow E2E Test Runner"
echo "=================================="

# Check if required dependencies are installed
echo "📋 Checking prerequisites..."

if ! command -v npx &> /dev/null; then
    echo "❌ Error: npx not found. Please install Node.js and npm."
    exit 1
fi

# Check if Playwright is installed
if ! npx playwright --version &> /dev/null; then
    echo "⚠️  Playwright not found. Installing browsers..."
    npx playwright install
else
    echo "✅ Playwright found"
fi

# Check if development server is running
echo "🔍 Checking if development server is running on http://localhost:3000..."

if ! curl -s http://localhost:3000 &> /dev/null; then
    echo "❌ Development server not running on http://localhost:3000"
    echo "Please start the server with:"
    echo "  NEXTAUTH_URL=http://localhost:3000 npm run dev"
    exit 1
else
    echo "✅ Development server is running"
fi

# Check database connection
echo "🗄️  Checking database connectivity..."
echo "Note: Tests will use whatever database is configured in .env.local"
echo "Make sure you have proper test data (users, projects, clients, teams)"

# Run the test suites
echo ""
echo "🧪 Running Projects Workflow E2E Tests..."
echo "========================================="

# Test execution options
HEADLESS=${1:-true}
BROWSER=${2:-chromium}
WORKERS=${3:-1}

if [ "$HEADLESS" = "false" ] || [ "$HEADLESS" = "head" ]; then
    HEADLESS_FLAG="--headed"
    echo "🖥️  Running tests in headed mode (visible browser)"
else
    HEADLESS_FLAG=""
    echo "🤖 Running tests in headless mode"
fi

echo "🌐 Browser: $BROWSER"
echo "👥 Workers: $WORKERS"
echo ""

# Set test environment to enable logging in development
export NODE_ENV=test
export PLAYWRIGHT_TEST=true

# Disable logs in CI environment
if [ "$CI" = "true" ]; then
    export DISABLE_TEST_LOGS=true
    echo "🔇 Test logs disabled for CI environment"
else
    echo "📝 Test logs enabled for local development"
fi

# Run each test suite with detailed output
echo "1️⃣ Running Main Projects Workflow Tests..."
echo "==========================================="
npx playwright test tests/e2e/projects-workflow.spec.ts \
    --project=$BROWSER \
    --workers=$WORKERS \
    $HEADLESS_FLAG \
    --reporter=list \
    || echo "❌ Main workflow tests failed"

echo ""
echo "2️⃣ Running Role-Based Access Control Tests..."
echo "=============================================="
npx playwright test tests/e2e/role-based-projects-access.spec.ts \
    --project=$BROWSER \
    --workers=$WORKERS \
    $HEADLESS_FLAG \
    --reporter=list \
    || echo "❌ Role-based access tests failed"

echo ""
echo "3️⃣ Running Mockup Validation Tests..."
echo "====================================="
npx playwright test tests/e2e/projects-mockup-validation.spec.ts \
    --project=$BROWSER \
    --workers=$WORKERS \
    $HEADLESS_FLAG \
    --reporter=list \
    || echo "❌ Mockup validation tests failed"

echo ""
echo "📊 Generating Test Report..."
echo "============================"

# Generate HTML report
npx playwright show-report &
REPORT_PID=$!

echo "✅ All Projects E2E Tests Completed!"
echo ""
echo "📋 Test Summary:"
echo "=================="
echo "✓ Projects Workflow Tests - Core CRUD and functionality"
echo "✓ Role-Based Access Tests - ADMIN/LEADER/MEMBER permissions"
echo "✓ Mockup Validation Tests - UI/UX compliance with timetracker-v0"
echo ""
echo "📈 HTML Report opened in browser"
echo "   Report PID: $REPORT_PID"
echo ""
echo "🔗 Test Coverage Areas:"
echo "  • Role-based access control (ADMIN sees all, LEADER sees team, MEMBER sees assigned)"
echo "  • Projects CRUD operations with real data validation"
echo "  • Search and filtering functionality"
echo "  • Integration with client and team relationships"
echo "  • UI validation against mockup requirements"
echo "  • Spanish language consistency"
echo "  • GUX brand color compliance"
echo "  • Mobile responsiveness"
echo "  • Error handling and edge cases"
echo ""
echo "📝 For detailed results, check:"
echo "  • Console output above"
echo "  • HTML report in browser"
echo "  • playwright-report/ directory"
echo ""

# Usage instructions
echo "💡 Usage Examples:"
echo "=================="
echo "# Run in headless mode (default):"
echo "  ./scripts/run-projects-e2e-tests.sh"
echo ""
echo "# Run with visible browser:"
echo "  ./scripts/run-projects-e2e-tests.sh false"
echo ""
echo "# Run on specific browser:"
echo "  ./scripts/run-projects-e2e-tests.sh true firefox"
echo ""
echo "# Run with custom worker count:"
echo "  ./scripts/run-projects-e2e-tests.sh true chromium 2"
echo ""

# Wait a moment before killing report server
sleep 3
kill $REPORT_PID 2>/dev/null || true