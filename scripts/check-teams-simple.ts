// Simple teams check without environment variables
import fetch from 'node-fetch'

async function checkTeamsAPI() {
  try {
    console.log('🔍 Testing teams API...')
    
    // Test if API is accessible
    const response = await fetch('http://localhost:3000/api/teams')
    console.log(`📊 Status: ${response.status}`)
    
    if (response.status === 401 || response.status === 403) {
      console.log('🔒 API requires authentication - this is expected')
      console.log('📝 Response:', await response.text())
      return
    }
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Teams API Response:', JSON.stringify(data, null, 2))
    } else {
      console.log('❌ Error response:', await response.text())
    }
    
  } catch (error) {
    console.error('❌ Error:', error)
  }
}

checkTeamsAPI()