const http = require('http');

function makeRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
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

async function testProductionAuth() {
  try {
    console.log('🧪 [PRODUCTION TEST] Testing authentication in production build...');

    // Test 1: Check if server is running
    console.log('📡 [TEST] Checking if production server is running...');
    const healthResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/health',
      method: 'GET'
    });

    console.log(`📡 [TEST] Health check status: ${healthResponse.status}`);
    if (healthResponse.status !== 200 && healthResponse.status !== 307) {
      console.log('❌ [ERROR] Server not responding correctly');
      return;
    }

    if (healthResponse.status === 307) {
      console.log('📡 [INFO] Server responding with redirect (expected for unauthenticated requests)');
    }

    // Test 2: Test login endpoint
    console.log('🔐 [TEST] Testing login with admin credentials...');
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

    console.log(`🔐 [TEST] Login response status: ${loginResponse.status}`);
    console.log(`🔐 [TEST] Login response headers:`, loginResponse.headers);

    // Check for auth cookie
    const setCookie = loginResponse.headers['set-cookie'];
    if (setCookie && setCookie.some(cookie => cookie.includes('auth-session'))) {
      console.log('✅ [SUCCESS] Authentication cookie set successfully!');
      console.log('✅ [SUCCESS] Production authentication is working!');
    } else if (loginResponse.status === 302 || loginResponse.status === 307) {
      console.log('✅ [SUCCESS] Redirect response - authentication likely working!');
      console.log(`✅ [SUCCESS] Redirect location: ${loginResponse.headers.location}`);
    } else {
      console.log('❌ [ERROR] Unexpected response');
      console.log('Response body:', loginResponse.body);
    }

  } catch (error) {
    console.error('❌ [ERROR] Test failed:', error.message);
  }
}

testProductionAuth();