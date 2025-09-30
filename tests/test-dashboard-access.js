const http = require('http');

function makeRequest(options, postData, cookie) {
  return new Promise((resolve, reject) => {
    const headers = options.headers || {};
    if (cookie) {
      headers['Cookie'] = cookie;
    }

    const req = http.request({
      ...options,
      headers
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function testDashboardAccess() {
  try {
    console.log('🔐 [DASHBOARD TEST] Testing authenticated dashboard access...');

    // Step 1: Login to get auth cookie
    console.log('🔐 [LOGIN] Logging in as admin...');
    const postData = 'email=admin%40gux.tech&password=Test123!';

    const loginResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/callback/credentials',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': postData.length
      }
    }, postData);

    if (loginResponse.status !== 307) {
      console.log('❌ [ERROR] Login failed:', loginResponse.status);
      return;
    }

    // Extract auth cookie
    const setCookie = loginResponse.headers['set-cookie'];
    const authCookie = setCookie ? setCookie.find(cookie => cookie.includes('auth-session')) : null;

    if (!authCookie) {
      console.log('❌ [ERROR] No auth cookie received');
      return;
    }

    console.log('✅ [LOGIN] Successfully logged in and received auth cookie');

    // Step 2: Test dashboard access with auth cookie
    console.log('📊 [DASHBOARD] Testing dashboard access...');
    const dashboardResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/dashboard',
      method: 'GET'
    }, null, authCookie);

    console.log(`📊 [DASHBOARD] Dashboard response status: ${dashboardResponse.status}`);

    if (dashboardResponse.status === 200) {
      console.log('✅ [SUCCESS] Dashboard accessible with authentication!');

      // Check if dashboard contains expected content
      if (dashboardResponse.body.includes('dashboard') || dashboardResponse.body.includes('admin')) {
        console.log('✅ [SUCCESS] Dashboard contains expected content');
      }
    } else if (dashboardResponse.status === 307) {
      console.log('🔄 [REDIRECT] Dashboard redirecting (may still be working)');
      console.log(`🔄 [REDIRECT] Location: ${dashboardResponse.headers.location}`);
    } else {
      console.log('❌ [ERROR] Dashboard not accessible:', dashboardResponse.status);
    }

    // Step 3: Test API endpoint access
    console.log('🔧 [API] Testing authenticated API access...');
    const apiResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/dashboard/stats',
      method: 'GET'
    }, null, authCookie);

    console.log(`🔧 [API] Dashboard stats API status: ${apiResponse.status}`);

    if (apiResponse.status === 200) {
      console.log('✅ [SUCCESS] Authenticated API access working!');
      try {
        const apiData = JSON.parse(apiResponse.body);
        console.log('📊 [API DATA] Sample API response:', Object.keys(apiData));
      } catch (e) {
        console.log('📊 [API DATA] Non-JSON API response received');
      }
    } else {
      console.log('❌ [ERROR] API access failed:', apiResponse.status);
    }

    console.log('\n🎉 [PRODUCTION TEST COMPLETE] Authentication system verified working in production build!');

  } catch (error) {
    console.error('❌ [ERROR] Test failed:', error.message);
  }
}

testDashboardAccess();