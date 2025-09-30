import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'

async function listMongoDatabases() {
  const client = new MongoClient(MONGO_URL)
  
  try {
    console.log('Connecting to MongoDB local...')
    await client.connect()
    
    const admin = client.db().admin()
    const dbList = await admin.listDatabases()
    
    console.log('\n=== AVAILABLE MONGODB DATABASES ===')
    dbList.databases.forEach(db => {
      console.log(`- ${db.name} (${db.sizeOnDisk} bytes)`)
    })
    
    // Check common timetracker database names
    const possibleNames = ['timetracker', 'timetracker-legacy', 'gux-timetracker', 'legacy']
    
    for (const dbName of possibleNames) {
      try {
        const db = client.db(dbName)
        const collections = await db.listCollections().toArray()
        
        if (collections.length > 0) {
          console.log(`\n=== COLLECTIONS IN ${dbName} ===`)
          collections.forEach(col => {
            console.log(`- ${col.name}`)
          })
          
          // Check if it has users collection
          const usersCollection = collections.find(col => 
            col.name === 'users' || col.name === 'usuarios'
          )
          
          if (usersCollection) {
            const usersCol = db.collection(usersCollection.name)
            const userCount = await usersCol.countDocuments()
            console.log(`\nUsers in ${dbName}.${usersCollection.name}: ${userCount}`)
            
            if (userCount > 0) {
              const sampleUser = await usersCol.findOne()
              console.log('\nSample user structure:')
              console.log(JSON.stringify(sampleUser, null, 2))
            }
          }
        }
      } catch (error) {
        // Database doesn't exist, skip
      }
    }
    
  } catch (error) {
    console.error('Error connecting to MongoDB:', error)
  } finally {
    await client.close()
  }
}

listMongoDatabases()