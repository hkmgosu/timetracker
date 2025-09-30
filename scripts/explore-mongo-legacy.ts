import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'

async function exploreMongoDB() {
  const client = new MongoClient(MONGO_URL)
  
  try {
    console.log('Connecting to MongoDB local...')
    await client.connect()
    
    const db = client.db('timetracker_legacy')
    const collections = await db.listCollections().toArray()
    
    console.log('\n=== COLLECTIONS IN timetracker_legacy ===')
    collections.forEach(col => {
      console.log(`- ${col.name}`)
    })
    
    // Check each collection for user-like data
    for (const collection of collections) {
      const col = db.collection(collection.name)
      const count = await col.countDocuments()
      console.log(`\n${collection.name}: ${count} documents`)
      
      if (count > 0) {
        const sample = await col.findOne()
        
        // Check if it looks like user data
        if (sample && (sample.email || sample.rol || sample.role || sample.nombre || sample.name)) {
          console.log(`\n--- SAMPLE DOCUMENT FROM ${collection.name} ---`)
          console.log(JSON.stringify(sample, null, 2))
          
          // If it has email and role info, list all users
          if (sample.email && (sample.rol || sample.role)) {
            const allUsers = await col.find({}).toArray()
            console.log(`\n=== ALL USERS IN ${collection.name} ===`)
            allUsers.forEach(user => {
              console.log(`Email: ${user.email} | Name: ${user.nombre || user.name || 'N/A'} | Role: ${user.rol || user.role || 'N/A'} | Type: ${user.tipo || user.type || 'N/A'}`)
            })
          }
        }
      }
    }
    
  } catch (error) {
    console.error('Error connecting to MongoDB:', error)
  } finally {
    await client.close()
  }
}

exploreMongoDB()