# E2E Test Organization

## Folder Structure

```
tests/e2e/
├── auth/              # Authentication & Security Tests
├── admin/             # Admin-specific functionality
├── projects/          # Project management tests
├── teams/             # Team management tests
├── clients/           # Client management tests (future)
├── tasks/             # Task management tests (future)
├── reports/           # Reporting tests (future)
└── README.md          # This file
```

## Test Types

### Authentication Tests (`auth/`)
- **authentication-security.spec.ts** - Login, logout, session management
- **admin-login-verification.spec.ts** - Admin-specific authentication

### Admin Tests (`admin/`)
- **admin-workflow.spec.ts** - Complete admin workflow testing
- **admin-clients-crud.spec.ts** - Admin client management
- **admin-project-management.spec.ts** - Admin project operations
- **admin-team-management.spec.ts** - Admin team operations
- **check-teams.js** - Database validation script

### Project Tests (`projects/`)
- **projects-workflow.spec.ts** - Project CRUD operations
- **projects-mockup-validation.spec.ts** - UI compliance testing
- **projects-admin-workflow.spec.ts** - Admin project features
- **role-based-projects-access.spec.ts** - Permission testing
- **test-final-project-team-assignment.js** - Comprehensive team assignment test
- **test-project-*.js** - Various project creation scenarios

### Team Tests (`teams/`)
- **admin-team-management.spec.ts** - Team CRUD operations
- **test-team-assignment-debug.js** - Team assignment debugging

### Core Tests (root level)
- **complete-workflow.spec.ts** - End-to-end workflow validation
- **api-integration.spec.ts** - API endpoint testing
- **mockup-compliance.spec.ts** - Overall UI compliance
- **weekly-hours-chart.spec.ts** - Chart component testing

## Running Tests

### All Tests
```bash
npm run test:e2e
```

### By Module
```bash
# Projects
cd tests/e2e/projects
DISPLAY=:0 node test-final-project-team-assignment.js

# Teams
cd tests/e2e/teams
DISPLAY=:0 node test-team-assignment-debug.js

# Admin validation
cd tests/e2e/admin
DATABASE_URL="..." node check-teams.js
```

### Specific Test Categories
```bash
# Authentication
npm run test:e2e tests/e2e/auth/

# Admin workflows
npm run test:e2e tests/e2e/admin/

# Project management
npm run test:e2e tests/e2e/projects/
```

## Test Naming Convention

### JavaScript Files (.js)
- **Purpose**: Visual testing with browser automation
- **Format**: `test-[module]-[scenario].js`
- **Examples**:
  - `test-project-team-assignment.js`
  - `test-team-assignment-debug.js`

### TypeScript Spec Files (.spec.ts)
- **Purpose**: Playwright E2E testing with assertions
- **Format**: `[module]-[scenario].spec.ts`
- **Examples**:
  - `projects-workflow.spec.ts`
  - `admin-team-management.spec.ts`

### Utility Scripts
- **Purpose**: Database validation, setup, debugging
- **Format**: `[action]-[resource].js`
- **Examples**:
  - `check-teams.js`
  - `validate-data.js`

## Key Test Scenarios

### Team Assignment Functionality
1. **Session Authentication** - Verify admin login
2. **Context Loading** - ProjectsContext loads teams after auth
3. **UI Display** - Team checkboxes appear in project form
4. **Multiple Selection** - Can select/deselect multiple teams
5. **Form Submission** - Project created with team assignments
6. **Verification** - Teams visible in project details

### Form Validation
1. **Required Fields** - Name, client, description validation
2. **Field Formats** - Email, dates, numbers validation
3. **Role-based Access** - Team assignment only for admin/leaders
4. **Error Handling** - Proper error messages display

### Database Integration
1. **Data Persistence** - Form submissions save to database
2. **Relationship Integrity** - FK relationships maintained
3. **Multi-tenant Security** - Organization isolation working
4. **Soft Deletion** - Inactive records handled properly

## Debugging Tips

### Common Issues
1. **Teams not loading**: Check session authentication timing
2. **UI elements not found**: Verify React component rendering
3. **Database connectivity**: Restart dev server, check connection
4. **Test timeouts**: Increase wait times for network calls

### Useful Debug Commands
```bash
# Check database teams
DATABASE_URL="..." node tests/e2e/admin/check-teams.js

# Visual debugging (keeps browser open)
DISPLAY=:0 node tests/e2e/projects/test-final-project-team-assignment.js

# Check server logs
tail -f logs/server.log
```

## Contributing

### Adding New Tests
1. Choose appropriate module folder
2. Follow naming convention
3. Include comprehensive logging
4. Add browser-open option for debugging
5. Update this README

### Test Requirements
- ✅ Real authentication with admin@gux.tech
- ✅ Database integration (no mocking)
- ✅ Visual feedback with console logging
- ✅ Error handling and debugging info
- ✅ Cross-browser compatibility (where applicable)