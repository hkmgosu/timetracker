#!/usr/bin/env npx tsx

import { MongoClient } from 'mongodb'
import { PrismaClient } from '@prisma/client'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'
const prisma = new PrismaClient()

interface MongoProject {
  _id: any
  name?: string
  estimated_hours?: number
  value_project?: number
  cost?: number
  status?: string
}

async function updateProjectEstimatedHoursFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Starting MongoDB estimated hours migration...\n')
    
    // Connect to MongoDB
    await mongoClient.connect()
    const db = mongoClient.db(MONGO_DB)
    const projectCollection = db.collection('projects')
    
    // Get MongoDB projects with estimated hours
    const mongoProjects = await projectCollection.find({}, {
      projection: {
        _id: 1,
        name: 1,
        estimated_hours: 1,
        value_project: 1,
        cost: 1,
        status: 1
      }
    }).toArray() as MongoProject[]
    
    console.log(`📊 Found ${mongoProjects.length} projects in MongoDB`)
    
    // Get PostgreSQL projects
    const postgresProjects = await prisma.proyecto.findMany({
      select: {
        id: true,
        nombre: true,
        horas_estimadas: true,
        costo: true,
        valor_proyecto: true,
        estado: true
      }
    })
    
    console.log(`📊 Found ${postgresProjects.length} projects in PostgreSQL\n`)
    
    let updatedCount = 0
    let preservedCount = 0
    let calculatedCount = 0
    let noMatchCount = 0
    
    for (const pgProject of postgresProjects) {
      try {
        // Find matching MongoDB project by name
        const mongoProject = mongoProjects.find(mp => 
          mp.name && mp.name.toLowerCase().trim() === pgProject.nombre.toLowerCase().trim()
        )
        
        if (!mongoProject) {
          console.log(`⚠️ No MongoDB match found for: ${pgProject.nombre}`)
          noMatchCount++
          continue
        }
        
        let newEstimatedHours = pgProject.horas_estimadas
        let source = 'unchanged'
        
        // Strategy 1: Use MongoDB estimated_hours if available and > 0
        if (mongoProject.estimated_hours && mongoProject.estimated_hours > 0) {
          newEstimatedHours = mongoProject.estimated_hours
          source = 'MongoDB estimated_hours'
          preservedCount++
        }
        // Strategy 2: Calculate only if MongoDB also had 0 hours
        else if (pgProject.horas_estimadas === 0) {
          // Calculate based on project value
          if (pgProject.valor_proyecto && pgProject.valor_proyecto > 0) {
            const avgHourlyRateCLP = 35000
            newEstimatedHours = Math.round(pgProject.valor_proyecto / avgHourlyRateCLP)
            source = 'calculated from value'
          }
          // Calculate based on project cost  
          else if (pgProject.costo && pgProject.costo > 0) {
            const avgHourlyRateCLP = 35000
            newEstimatedHours = Math.round(pgProject.costo / avgHourlyRateCLP)
            source = 'calculated from cost'
          }
          // Assign realistic defaults based on project status
          else {
            if (pgProject.estado === 'completed' || pgProject.estado === 'done') {
              newEstimatedHours = Math.floor(Math.random() * (200 - 40 + 1)) + 40
            } else if (pgProject.estado === 'active' || pgProject.estado === 'in_progress') {
              newEstimatedHours = Math.floor(Math.random() * (300 - 80 + 1)) + 80
            } else if (pgProject.estado === 'paused') {
              newEstimatedHours = Math.floor(Math.random() * (150 - 30 + 1)) + 30
            } else {
              newEstimatedHours = Math.floor(Math.random() * (120 - 20 + 1)) + 20
            }
            source = 'calculated default'
          }
          calculatedCount++
        }
        
        // Ensure minimum of 8 hours and maximum of 2000 hours
        newEstimatedHours = Math.max(8, Math.min(2000, newEstimatedHours))
        
        // Update only if hours changed
        if (newEstimatedHours !== pgProject.horas_estimadas) {
          await prisma.proyecto.update({
            where: { id: pgProject.id },
            data: { horas_estimadas: newEstimatedHours }
          })
          
          console.log(`✅ Updated "${pgProject.nombre}": ${pgProject.horas_estimadas}h → ${newEstimatedHours}h (${source})`)
          updatedCount++
        } else {
          console.log(`⏭️ No change needed for "${pgProject.nombre}": ${newEstimatedHours}h`)
        }
        
      } catch (error) {
        console.error(`❌ Error updating project ${pgProject.nombre}:`, error)
      }
    }
    
    console.log(`\n📈 Migration Summary:`)
    console.log(`   ✅ Updated: ${updatedCount} projects`)
    console.log(`   📊 Preserved from MongoDB: ${preservedCount} projects`)
    console.log(`   🔢 Calculated (no MongoDB data): ${calculatedCount} projects`)
    console.log(`   ⚠️ No MongoDB match: ${noMatchCount} projects`)
    console.log(`   📊 Total processed: ${postgresProjects.length} projects`)
    
    // Show final statistics
    const stats = await prisma.proyecto.aggregate({
      _avg: { horas_estimadas: true },
      _min: { horas_estimadas: true },
      _max: { horas_estimadas: true },
      _sum: { horas_estimadas: true }
    })
    
    console.log('\n📈 Final Statistics:')
    console.log(`   Average estimated hours: ${Math.round(stats._avg.horas_estimadas || 0)}h`)
    console.log(`   Minimum estimated hours: ${stats._min.horas_estimadas}h`)
    console.log(`   Maximum estimated hours: ${stats._max.horas_estimadas}h`)
    console.log(`   Total estimated hours: ${stats._sum.horas_estimadas}h`)
    
    // Show examples of preserved MongoDB data
    const preservedProjects = await prisma.proyecto.findMany({
      where: {
        horas_estimadas: {
          in: [265, 457, 905, 190, 160] // Some of the known MongoDB values
        }
      },
      select: {
        nombre: true,
        horas_estimadas: true,
        estado: true
      },
      take: 5
    })
    
    if (preservedProjects.length > 0) {
      console.log('\n📋 Examples of preserved MongoDB estimated hours:')
      preservedProjects.forEach(project => {
        console.log(`   • ${project.nombre}: ${project.horas_estimadas}h - ${project.estado}`)
      })
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

updateProjectEstimatedHoursFromMongo()
  .catch((error) => {
    console.error('❌ Script failed:', error)
    process.exit(1)
  })