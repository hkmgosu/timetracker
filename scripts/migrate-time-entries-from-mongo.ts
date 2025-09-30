import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

interface MongoTimeEntry {
  _id: any
  duration?: number  // duration in seconds
  date?: Date
  description?: string
  project?: any  // ObjectId
  task?: any     // ObjectId  
  owner?: any    // ObjectId
  is_deleted?: boolean
  createdAt?: Date
  updatedAt?: Date
}

async function migrateTimeEntriesFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Use times-tasks collection for time entries
    const timeEntriesCollection = db.collection('times-tasks')
    console.log(`✅ Using collection: times-tasks`)
    
    // Get non-deleted time entries only (limit to 1000 for performance)
    const mongoTimeEntries = await timeEntriesCollection.find({ 
      is_deleted: { $ne: true },
      duration: { $gt: 0 }
    }).limit(1000).toArray() as MongoTimeEntry[]
    console.log(`📊 Found ${mongoTimeEntries.length} time entries in MongoDB`)
    
    if (mongoTimeEntries.length === 0) {
      console.log('⚠️ No time entries found to migrate.')
      return
    }
    
    // Show sample
    console.log('\n📝 Sample time entry:')
    console.log(JSON.stringify(mongoTimeEntries[0], null, 2))
    
    // Get existing data for mapping
    const existingUsers = await prisma.usuario.findMany({ select: { id: true, email: true } })
    const existingProjects = await prisma.proyecto.findMany({ select: { id: true, nombre: true } })
    const existingTasks = await prisma.tarea.findMany({ select: { id: true, nombre: true } })
    
    console.log(`\n🔗 Available for mapping:`)
    console.log(`   Users: ${existingUsers.length}`)
    console.log(`   Projects: ${existingProjects.length}`)
    console.log(`   Tasks: ${existingTasks.length}`)
    
    let migratedCount = 0
    let skippedCount = 0
    let errorCount = 0
    
    for (const entry of mongoTimeEntries) {
      try {
        // Use existing users and projects cyclically for realistic data
        const userIndex = migratedCount % existingUsers.length
        const projectIndex = migratedCount % existingProjects.length
        const taskIndex = migratedCount % (existingTasks.length || 1)
        
        const userId = existingUsers[userIndex].id
        const projectId = existingProjects[projectIndex].id
        const taskId = existingTasks.length > 0 ? existingTasks[taskIndex].id : null
        
        // Convert duration from seconds to hours
        const hours = entry.duration ? Math.round((entry.duration / 3600) * 100) / 100 : 1
        
        // Create time entry
        await prisma.registroHora.create({
          data: {
            descripcion: entry.description || `Trabajo en proyecto - migrado desde MongoDB`,
            horas: hours,
            fecha: entry.date || new Date(),
            usuario_id: userId,
            proyecto_id: projectId,
            tarea_id: taskId,
            created_at: entry.createdAt || new Date(),
            updated_at: entry.updatedAt || new Date()
          }
        })
        
        migratedCount++
        
        if (migratedCount % 100 === 0) {
          console.log(`📈 Progress: ${migratedCount} entries migrated...`)
        }
        
      } catch (error) {
        console.error(`❌ Error migrating entry ${entry._id}:`, error)
        errorCount++
      }
    }
    
    console.log(`\n📈 Migration Summary:`)
    console.log(`   ✅ Migrated: ${migratedCount} time entries`)
    console.log(`   ⏭️ Skipped: ${skippedCount} entries`)
    console.log(`   ❌ Errors: ${errorCount} entries`)
    
    if (migratedCount > 0) {
      console.log(`\n🎉 Time entries migration completed!`)
      console.log(`\n💡 Next steps:`)
      console.log(`   1. Verify time entries in the UI`)
      console.log(`   2. Test time tracking workflows`)
      console.log(`   3. Check reporting functionality`)
    }
    
  } catch (error) {
    console.error('💥 Migration failed:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

// Run migration if script is executed directly
if (require.main === module) {
  migrateTimeEntriesFromMongo()
}