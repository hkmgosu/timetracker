#!/usr/bin/env npx tsx

import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function checkMongoEstimatedHours() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    const projectCollection = db.collection('projects')
    
    // Check all projects and their estimated_hours values
    const allProjects = await projectCollection.find({}, {
      projection: {
        name: 1,
        estimated_hours: 1,
        value_project: 1,
        advance_percentage: 1,
        cost: 1,
        status: 1
      }
    }).toArray()
    
    console.log(`📊 Found ${allProjects.length} projects in MongoDB\n`)
    
    // Group by estimated_hours values
    const estimatedHoursStats = {}
    const nonZeroEstimatedHours = []
    const withValueProject = []
    const withAdvancePercentage = []
    
    allProjects.forEach(project => {
      const hours = project.estimated_hours || 0
      estimatedHoursStats[hours] = (estimatedHoursStats[hours] || 0) + 1
      
      if (hours > 0) {
        nonZeroEstimatedHours.push({
          name: project.name,
          estimated_hours: hours,
          value_project: project.value_project,
          advance_percentage: project.advance_percentage,
          status: project.status
        })
      }
      
      if (project.value_project && project.value_project > 0) {
        withValueProject.push({
          name: project.name,
          value_project: project.value_project,
          estimated_hours: hours
        })
      }
      
      if (project.advance_percentage && project.advance_percentage > 0) {
        withAdvancePercentage.push({
          name: project.name,
          advance_percentage: project.advance_percentage,
          estimated_hours: hours
        })
      }
    })
    
    console.log('📈 Estimated Hours Distribution:')
    Object.entries(estimatedHoursStats).sort(([a], [b]) => Number(a) - Number(b)).forEach(([hours, count]) => {
      console.log(`   ${hours} hours: ${count} projects`)
    })
    
    console.log(`\n✅ Projects with non-zero estimated_hours: ${nonZeroEstimatedHours.length}`)
    if (nonZeroEstimatedHours.length > 0) {
      console.log('\n📋 Projects with estimated hours > 0:')
      nonZeroEstimatedHours.slice(0, 10).forEach(project => {
        console.log(`   • ${project.name}: ${project.estimated_hours}h (value: ${project.value_project}, advance: ${project.advance_percentage}%, status: ${project.status})`)
      })
      if (nonZeroEstimatedHours.length > 10) {
        console.log(`   ... and ${nonZeroEstimatedHours.length - 10} more`)
      }
    }
    
    console.log(`\n💰 Projects with value_project > 0: ${withValueProject.length}`)
    if (withValueProject.length > 0) {
      console.log('\n📋 Sample projects with value_project:')
      withValueProject.slice(0, 10).forEach(project => {
        console.log(`   • ${project.name}: $${project.value_project} (estimated: ${project.estimated_hours}h)`)
      })
      if (withValueProject.length > 10) {
        console.log(`   ... and ${withValueProject.length - 10} more`)
      }
    }
    
    console.log(`\n📈 Projects with advance_percentage > 0: ${withAdvancePercentage.length}`)
    if (withAdvancePercentage.length > 0) {
      console.log('\n📋 Sample projects with advance_percentage:')
      withAdvancePercentage.slice(0, 10).forEach(project => {
        console.log(`   • ${project.name}: ${project.advance_percentage}% (estimated: ${project.estimated_hours}h)`)
      })
      if (withAdvancePercentage.length > 10) {
        console.log(`   ... and ${withAdvancePercentage.length - 10} more`)
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking MongoDB estimated hours:', error)
  } finally {
    await mongoClient.close()
  }
}

checkMongoEstimatedHours()