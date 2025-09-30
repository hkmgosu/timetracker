import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function examineMongoIndustryData() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔍 Examining MongoDB for industry and cargo data...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check enterprises for industry-related fields
    console.log('=== ENTERPRISES COLLECTION ===')
    const enterprises = await db.collection('enterprises').find({}).limit(5).toArray()
    
    console.log(`Found ${enterprises.length} sample enterprises:`)
    enterprises.forEach((ent, index) => {
      console.log(`\nEnterprise ${index + 1}:`)
      console.log(`  Name: ${ent.name || 'N/A'}`)
      console.log(`  All keys: ${Object.keys(ent).join(', ')}`)
      
      // Look for industry-related fields
      const industryFields = ['industry', 'sector', 'business_type', 'category', 'area', 'rubro']
      const foundFields = industryFields.filter(field => ent[field])
      
      if (foundFields.length > 0) {
        console.log(`  Industry-related fields found:`)
        foundFields.forEach(field => {
          console.log(`    ${field}: ${ent[field]}`)
        })
      } else {
        console.log(`  No industry-related fields found`)
      }
    })
    
    // Check CLIENT users for position/cargo data
    console.log('\n\n=== CLIENT USERS (PERSONAS) ===')
    const clientUsers = await db.collection('users').find({ 
      type: 'CLIENT' 
    }).limit(5).toArray()
    
    console.log(`Found ${clientUsers.length} sample client users:`)
    clientUsers.forEach((user, index) => {
      console.log(`\nClient User ${index + 1}:`)
      console.log(`  Name: ${user.first_name || ''} ${user.last_name || ''}`)
      console.log(`  Position: ${user.position || 'N/A'}`)
      console.log(`  All keys: ${Object.keys(user).join(', ')}`)
      
      // Look for cargo/position related fields
      const cargoFields = ['position', 'cargo', 'job_title', 'role', 'title']
      const foundFields = cargoFields.filter(field => user[field])
      
      if (foundFields.length > 0) {
        console.log(`  Position-related fields found:`)
        foundFields.forEach(field => {
          console.log(`    ${field}: ${user[field]}`)
        })
      } else {
        console.log(`  No position-related fields found`)
      }
    })
    
    // Check what fields are most common
    console.log('\n\n=== FIELD ANALYSIS ===')
    
    // Get unique fields from enterprises
    const allEnterprises = await db.collection('enterprises').find({}).toArray()
    const enterpriseFields = new Set()
    allEnterprises.forEach(ent => {
      Object.keys(ent).forEach(key => enterpriseFields.add(key))
    })
    console.log('\nAll enterprise fields:', Array.from(enterpriseFields).sort().join(', '))
    
    // Get unique fields from client users
    const allClientUsers = await db.collection('users').find({ type: 'CLIENT' }).toArray()
    const clientUserFields = new Set()
    allClientUsers.forEach(user => {
      Object.keys(user).forEach(key => clientUserFields.add(key))
    })
    console.log('\nAll client user fields:', Array.from(clientUserFields).sort().join(', '))
    
  } catch (error) {
    console.error('❌ Error examining MongoDB:', error)
  } finally {
    await mongoClient.close()
  }
}

examineMongoIndustryData()