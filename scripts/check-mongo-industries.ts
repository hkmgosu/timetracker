#!/usr/bin/env tsx
import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'

async function checkMongoIndustries() {
  const client = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔍 Connecting to MongoDB to check industries...')
    await client.connect()
    
    const db = client.db('timetracker_legacy')
    
    // Check enterprises collection for industry field
    const enterprises = db.collection('enterprises')
    const enterpriseCount = await enterprises.countDocuments()
    console.log(`\n📊 Found ${enterpriseCount} enterprises in MongoDB`)
    
    // Get unique industries
    const uniqueIndustries = await enterprises.distinct('industria')
    console.log(`\n🏭 Unique industries found in enterprises collection:`)
    uniqueIndustries.forEach(industry => {
      if (industry) console.log(`   - ${industry}`)
    })
    
    // Sample some enterprises with their industries
    console.log('\n📋 Sample enterprises with industries:')
    const samples = await enterprises.find({ industria: { $exists: true, $ne: null } }).limit(10).toArray()
    samples.forEach(enterprise => {
      console.log(`   - ${enterprise.name}: ${enterprise.industria}`)
    })
    
    // Check for type_client field
    const uniqueTypeClients = await enterprises.distinct('type_client')
    console.log(`\n📊 Unique type_client values found:`)
    uniqueTypeClients.forEach(type => {
      if (type) console.log(`   - ${type}`)
    })
    
    // Check pivot-enterprise-contract collection
    const pivotContract = db.collection('pivot-enterprise-contract')
    const pivotCount = await pivotContract.countDocuments()
    console.log(`\n📊 Found ${pivotCount} pivot-enterprise-contract documents`)
    
    if (pivotCount > 0) {
      const pivotSample = await pivotContract.findOne()
      console.log('\n📋 Sample pivot-enterprise-contract document:')
      console.log(JSON.stringify(pivotSample, null, 2))
    }
    
    // Check users collection for positions
    const users = db.collection('users')
    const userPositions = await users.distinct('position')
    console.log(`\n👤 Unique positions found in users collection:`)
    userPositions.forEach(position => {
      if (position) console.log(`   - ${position}`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await client.close()
  }
}

checkMongoIndustries()