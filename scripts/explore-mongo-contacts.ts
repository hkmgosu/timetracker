import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function exploreMongoContacts() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔍 Exploring MongoDB for client contacts/personas...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check the pivot table that might link enterprises to contacts
    const pivotCollection = 'pivot-enterprise-contact'
    const pivotExists = await db.listCollections({ name: pivotCollection }).hasNext()
    
    if (pivotExists) {
      const pivotCount = await db.collection(pivotCollection).countDocuments()
      console.log(`📊 Found '${pivotCollection}' collection with ${pivotCount} documents`)
      
      // Get sample documents
      const pivotSamples = await db.collection(pivotCollection).find({}).limit(5).toArray()
      console.log('\n🔍 Pivot table samples:')
      pivotSamples.forEach((doc, index) => {
        console.log(`\n   Record ${index + 1}:`)
        console.log(`     Keys:`, Object.keys(doc))
        console.log(`     Sample:`, JSON.stringify(doc, null, 2))
      })
    }
    
    // Check users collection for CLIENT type users (these might be client contacts)
    const clientUsers = await db.collection('users').find({ 
      type: 'CLIENT' 
    }).limit(10).toArray()
    
    console.log(`\n📊 Found ${clientUsers.length} CLIENT type users:`)
    clientUsers.forEach((user, index) => {
      console.log(`\n   Client ${index + 1}:`)
      console.log(`     Name: ${user.first_name} ${user.last_name}`)
      console.log(`     Email: ${user.email}`)
      console.log(`     Phone: ${user.phone || 'N/A'}`)
      console.log(`     Enterprise: ${user.enterprise || 'N/A'}`)
      console.log(`     Position: ${user.position || 'N/A'}`)
      console.log(`     Type: ${user.type}`)
    })
    
    // Check if there are any contact-specific collections
    const collections = await db.listCollections().toArray()
    const contactCollections = collections.filter(col => 
      col.name.toLowerCase().includes('contact') || 
      col.name.toLowerCase().includes('person') ||
      col.name.toLowerCase().includes('client')
    )
    
    console.log('\n📋 Collections that might contain contacts:')
    for (const collection of contactCollections) {
      const count = await db.collection(collection.name).countDocuments()
      console.log(`   - ${collection.name}: ${count} documents`)
      
      if (count > 0) {
        const sample = await db.collection(collection.name).findOne()
        console.log(`     Sample keys:`, Object.keys(sample || {}))
      }
    }
    
  } catch (error) {
    console.error('❌ Error exploring contacts:', error)
  } finally {
    await mongoClient.close()
  }
}

exploreMongoContacts()