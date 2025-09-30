// Quick debug script to check actual data being returned by APIs

console.log('🔍 Testing data display issues...')

// Test if we can access localhost directly
const testUrl = 'http://localhost:3000'

async function testAPIs() {
  try {
    console.log('\n📊 Testing Teams API...')
    const teamsResponse = await fetch(`${testUrl}/api/teams`)
    
    if (teamsResponse.status === 401) {
      console.log('❌ Teams API requires authentication')
      console.log('🔒 Response status:', teamsResponse.status)
    } else if (teamsResponse.ok) {
      const teamsData = await teamsResponse.json()
      console.log('✅ Teams API Response:')
      console.log('- Number of teams:', teamsData.teams?.length || 0)
      console.log('- First team example:', teamsData.teams?.[0] || 'No teams')
    } else {
      console.log('❌ Teams API Error:', teamsResponse.status)
    }

    console.log('\n📊 Testing Projects API...')
    const projectsResponse = await fetch(`${testUrl}/api/projects`)
    
    if (projectsResponse.status === 401) {
      console.log('❌ Projects API requires authentication')
    } else if (projectsResponse.ok) {
      const projectsData = await projectsResponse.json()
      console.log('✅ Projects API Response:')
      console.log('- Number of projects:', projectsData.projects?.length || 0)
      console.log('- First project example:', projectsData.projects?.[0] || 'No projects')
    }

    console.log('\n📊 Testing Tasks API...')
    const tasksResponse = await fetch(`${testUrl}/api/tasks`)
    
    if (tasksResponse.status === 401) {
      console.log('❌ Tasks API requires authentication')
    } else if (tasksResponse.ok) {
      const tasksData = await tasksResponse.json()
      console.log('✅ Tasks API Response:')
      console.log('- Number of tasks:', tasksData.tasks?.length || 0)
      console.log('- First task example:', tasksData.tasks?.[0] || 'No tasks')
    }

  } catch (error) {
    console.error('❌ Error testing APIs:', error)
  }
}

testAPIs()