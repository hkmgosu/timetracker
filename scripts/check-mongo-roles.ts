import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017/timetracker_legacy'

async function checkMongoRoles() {
  const client = new MongoClient(MONGO_URL)
  
  try {
    console.log('Connecting to MongoDB local database...')
    await client.connect()
    
    const db = client.db('timetracker_legacy')
    const usersCollection = db.collection('users')
    
    const users = await usersCollection.find({}).toArray()
    
    console.log('\n=== USERS AND ROLES IN MONGODB LEGACY DATABASE ===')
    users.forEach(user => {
      console.log(`Email: ${user.email} | Name: ${user.nombre || user.name || 'N/A'} | Role: ${user.rol || user.role || 'N/A'} | Type: ${user.tipo || user.type || 'N/A'}`)
    })

    console.log(`\nTotal users in MongoDB: ${users.length}`)
    
    // Show role distribution
    const roleCount = users.reduce((acc, user) => {
      const role = user.rol || user.role || 'UNKNOWN'
      acc[role] = (acc[role] || 0) + 1
      return acc
    }, {})
    
    console.log('\n=== ROLE DISTRIBUTION IN MONGODB ===')
    Object.entries(roleCount).forEach(([role, count]) => {
      console.log(`${role}: ${count}`)
    })
    
  } catch (error) {
    console.error('Error connecting to MongoDB:', error)
  } finally {
    await client.close()
  }
}

checkMongoRoles()