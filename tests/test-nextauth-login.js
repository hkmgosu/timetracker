const https = require('http');

async function testLogin() {
  console.log('🔐 Testing NextAuth login functionality...');

  try {
    // Test CSRF token endpoint
    const csrfResponse = await fetch('http://localhost:3000/api/auth/csrf');
    const csrfData = await csrfResponse.json();
    console.log('✅ CSRF Token:', csrfData.csrfToken);

    // Test session endpoint (should be empty)
    const sessionResponse = await fetch('http://localhost:3000/api/auth/session');
    const sessionData = await sessionResponse.json();
    console.log('📧 Session (before login):', sessionData);

    // Test credentials login via signIn
    const loginResponse = await fetch('http://localhost:3000/api/auth/signin/credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        email: 'admin@gux.tech',
        password: 'Test123!',
        csrfToken: csrfData.csrfToken
      })
    });

    console.log('🔑 Login Response Status:', loginResponse.status);
    console.log('🔑 Login Response Headers:', Object.fromEntries(loginResponse.headers.entries()));

    if (loginResponse.status === 200) {
      console.log('✅ Login successful! NextAuth is working correctly.');
    } else {
      console.log('❌ Login failed. Status:', loginResponse.status);
      const errorText = await loginResponse.text();
      console.log('Error response:', errorText);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testLogin();