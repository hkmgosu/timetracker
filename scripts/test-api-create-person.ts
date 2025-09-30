import fetch from 'node-fetch'

async function testCreatePerson() {
  const baseUrl = 'http://localhost:3000'
  
  // First login to get session
  console.log('🔐 Logging in...')
  const loginResponse = await fetch(`${baseUrl}/api/auth/signin/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: 'admin@admin.com',
      password: 'admin123'
    })
  })
  
  console.log('Login status:', loginResponse.status)
  
  // Extract cookies for subsequent requests
  const cookies = loginResponse.headers.get('set-cookie') || ''
  console.log('Cookies:', cookies.substring(0, 100) + '...')
  
  if (loginResponse.status === 200) {
    // Now create a test person
    console.log('\n👤 Creating test person...')
    const createResponse = await fetch(`${baseUrl}/api/clients/people`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies
      },
      body: JSON.stringify({
        firstName: 'Test',
        lastName: 'Person',
        email: 'test.person@example.com',
        phone: '+56912345678',
        position: 'Developer',
        clientType: 'Recurrente',
        status: 'Activo',
        companyId: null
      })
    })
    
    const createResult = await createResponse.json()
    console.log('Create status:', createResponse.status)
    console.log('Create result:', JSON.stringify(createResult, null, 2))
    
    if (createResponse.status === 201 && createResult.data) {
      const personId = createResult.data.id
      console.log('\n📝 Created person ID:', personId)
      
      // Now test updating the person
      console.log('\n✏️ Updating person...')
      const updateResponse = await fetch(`${baseUrl}/api/clients/people/${personId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': cookies
        },
        body: JSON.stringify({
          firstName: 'Updated Test',
          lastName: 'Updated Person',
          email: 'updated.test@example.com',
          phone: '+56987654321',
          position: 'Senior Developer',
          clientType: 'On-demand',
          status: 'Activo'
        })
      })
      
      const updateResult = await updateResponse.json()
      console.log('Update status:', updateResponse.status)
      console.log('Update result:', JSON.stringify(updateResult, null, 2))
      
      // Now get the person to verify data
      console.log('\n👀 Getting updated person...')
      const getResponse = await fetch(`${baseUrl}/api/clients/people`, {
        headers: {
          'Cookie': cookies
        }
      })
      
      const getResult = await getResponse.json()
      const person = getResult.people?.find((p: any) => p.id === personId)
      
      if (person) {
        console.log('Retrieved person:', JSON.stringify(person, null, 2))
        
        console.log('\n✅ Verification results:')
        console.log('Email matches:', person.email === 'updated.test@example.com')
        console.log('Phone matches:', person.phone === '+56987654321')
        console.log('Position matches:', person.position === 'Senior Developer')
        console.log('Type matches:', person.clientType === 'On-demand')
      } else {
        console.log('❌ Could not find created person')
      }
    }
  } else {
    console.log('❌ Login failed')
  }
}

testCreatePerson().catch(console.error)