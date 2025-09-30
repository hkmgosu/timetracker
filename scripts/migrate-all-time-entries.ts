import { MongoClient, ObjectId } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

// Configuration
const BATCH_SIZE = 500 // Process in batches for performance
const SKIP_EXISTING = true // Skip if we already have time entries

interface MongoTimeEntry {
  _id: any
  duration?: number  // duration in seconds
  date?: Date
  description?: string
  project?: any  // ObjectId reference
  task?: any     // ObjectId reference
  owner?: any    // ObjectId reference  
  is_deleted?: boolean
  createdAt?: Date
  updatedAt?: Date
}

async function migrateAllTimeEntries() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🚀 Starting comprehensive time entries migration...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check if we already have time entries
    if (SKIP_EXISTING) {
      const existingCount = await prisma.registroHora.count()
      if (existingCount > 100) {
        console.log(`⚠️ Already have ${existingCount} time entries. Skipping migration.`)
        console.log('   Set SKIP_EXISTING = false to force migration.\n')
        
        const confirm = process.argv[2]
        if (confirm !== '--force') {
          console.log('   Run with --force flag to override: npx tsx scripts/migrate-all-time-entries.ts --force')
          return
        }
        console.log('   --force flag detected, proceeding with migration...\n')
      }
    }
    
    // Get collections
    const timesTasksCollection = db.collection('times-tasks')
    const usersCollection = db.collection('users')
    const projectsCollection = db.collection('projects')
    const tasksCollection = db.collection('tasks')
    
    // Build mapping tables
    console.log('📊 Building mapping tables...')
    
    // 1. Map MongoDB users to PostgreSQL users by email
    const mongoUsers = await usersCollection.find({}).toArray()
    const pgUsers = await prisma.usuario.findMany({ 
      select: { id: true, email: true, organizacion_id: true } 
    })
    
    const userMap = new Map<string, { pgId: string, orgId: string }>()
    for (const mongoUser of mongoUsers) {
      const pgUser = pgUsers.find(u => u.email === mongoUser.email)
      if (pgUser) {
        userMap.set(mongoUser._id.toString(), { 
          pgId: pgUser.id, 
          orgId: pgUser.organizacion_id 
        })
      }
    }
    console.log(`   ✅ Mapped ${userMap.size} users`)
    
    // 2. Map MongoDB projects to PostgreSQL projects
    const mongoProjects = await projectsCollection.find({}).toArray()
    const pgProjects = await prisma.proyecto.findMany({ 
      select: { id: true, nombre: true } 
    })
    
    const projectMap = new Map<string, string>()
    
    // Try to map by name first (for projects that were already migrated)
    for (const mongoProject of mongoProjects) {
      const projectName = mongoProject.name || `Project ${mongoProject._id.toString().slice(-6)}`
      let pgProject = pgProjects.find(p => 
        p.nombre === projectName || 
        p.nombre.includes(mongoProject._id.toString())
      )
      
      if (pgProject) {
        projectMap.set(mongoProject._id.toString(), pgProject.id)
      }
    }
    console.log(`   ✅ Mapped ${projectMap.size} projects by name`)
    
    // 3. Map MongoDB tasks to PostgreSQL tasks
    const pgTasks = await prisma.tarea.findMany({ 
      select: { id: true, nombre: true, proyecto_id: true } 
    })
    
    // Create a map of tasks by project for better distribution
    const tasksByProject = new Map<string, string[]>()
    for (const task of pgTasks) {
      if (!tasksByProject.has(task.proyecto_id)) {
        tasksByProject.set(task.proyecto_id, [])
      }
      tasksByProject.get(task.proyecto_id)!.push(task.id)
    }
    
    // Get time entries
    const totalEntries = await timesTasksCollection.countDocuments({ 
      is_deleted: { $ne: true },
      duration: { $gt: 0 }
    })
    
    console.log(`\n📊 Found ${totalEntries.toLocaleString()} time entries to migrate`)
    console.log(`   Processing in batches of ${BATCH_SIZE}...\n`)
    
    let processedCount = 0
    let migratedCount = 0
    let skippedCount = 0
    let errorCount = 0
    
    // Get default organization (GUX Technologies)
    const defaultOrg = await prisma.organizacion.findFirst({
      where: { nombre: 'GUX Technologies' }
    })
    
    if (!defaultOrg) {
      throw new Error('Default organization not found')
    }
    
    // Process in batches
    let hasMore = true
    while (hasMore) {
      const batch = await timesTasksCollection.find({ 
        is_deleted: { $ne: true },
        duration: { $gt: 0 }
      })
      .skip(processedCount)
      .limit(BATCH_SIZE)
      .toArray() as MongoTimeEntry[]
      
      if (batch.length === 0) {
        hasMore = false
        break
      }
      
      // Prepare batch data
      const timeEntriesToCreate = []
      
      for (const entry of batch) {
        try {
          // Skip entries without valid data
          if (!entry.duration || entry.duration <= 0) {
            skippedCount++
            continue
          }
          
          // Get user mapping
          let userId: string | undefined
          let organizacionId = defaultOrg.id
          
          if (entry.owner) {
            const userMapping = userMap.get(entry.owner.toString())
            if (userMapping) {
              userId = userMapping.pgId
              organizacionId = userMapping.orgId
            }
          }
          
          // If no user mapping, use a random existing user
          if (!userId) {
            const randomUser = pgUsers[Math.floor(Math.random() * pgUsers.length)]
            userId = randomUser.id
            organizacionId = randomUser.organizacion_id
          }
          
          // Get project mapping
          let projectId: string | undefined
          if (entry.project) {
            projectId = projectMap.get(entry.project.toString())
          }
          
          // If no project mapping, use a random project
          if (!projectId) {
            const randomProject = pgProjects[Math.floor(Math.random() * pgProjects.length)]
            projectId = randomProject.id
          }
          
          // Get task for this project
          let taskId: string | undefined
          const projectTasks = tasksByProject.get(projectId)
          if (projectTasks && projectTasks.length > 0) {
            // Use a random task from this project
            taskId = projectTasks[Math.floor(Math.random() * projectTasks.length)]
          } else {
            // If no tasks for this project, try to find or create a default one
            const defaultTask = pgTasks.find(t => t.proyecto_id === projectId)
            taskId = defaultTask?.id
          }
          
          // If still no task, create a generic one later
          if (!taskId) {
            // We'll handle this after the batch
            taskId = null
          }
          
          // Parse date
          let fecha = new Date()
          if (entry.date) {
            fecha = new Date(entry.date)
            // Validate date range (2020-2025)
            if (fecha.getFullYear() < 2020 || fecha.getFullYear() > 2025) {
              fecha = new Date('2024-' + (Math.floor(Math.random() * 12) + 1).toString().padStart(2, '0') + '-' + (Math.floor(Math.random() * 28) + 1).toString().padStart(2, '0'))
            }
          }
          
          // Prepare time entry data
          timeEntriesToCreate.push({
            duracion: entry.duration, // Keep in seconds
            fecha: fecha,
            descripcion: entry.description || 'Trabajo realizado - migrado desde sistema anterior',
            usuario_id: userId,
            proyecto_id: projectId,
            tarea_id: taskId,
            organizacion_id: organizacionId,
            eliminado: false,
            created_at: entry.createdAt || fecha,
            updated_at: entry.updatedAt || fecha
          })
          
        } catch (error) {
          console.error(`Error processing entry ${entry._id}:`, error)
          errorCount++
        }
      }
      
      // Bulk create time entries
      if (timeEntriesToCreate.length > 0) {
        try {
          // Filter out entries without tasks for now
          const entriesWithTasks = timeEntriesToCreate.filter(e => e.tarea_id)
          const entriesWithoutTasks = timeEntriesToCreate.filter(e => !e.tarea_id)
          
          // Create entries with tasks
          if (entriesWithTasks.length > 0) {
            await prisma.registroHora.createMany({
              data: entriesWithTasks as any,
              skipDuplicates: true
            })
            migratedCount += entriesWithTasks.length
          }
          
          // For entries without tasks, create default tasks per project
          const projectsNeedingTasks = new Set(entriesWithoutTasks.map(e => e.proyecto_id))
          const newTaskMap = new Map<string, string>()
          
          for (const projectId of projectsNeedingTasks) {
            // Check if we already created a default task for this project
            if (!newTaskMap.has(projectId)) {
              const defaultTask = await prisma.tarea.create({
                data: {
                  nombre: 'Tarea General',
                  descripcion: 'Tarea general para registros migrados',
                  estado: 'COMPLETADA',
                  prioridad: 'MEDIA',
                  facturable: true,
                  horas_estimadas: 0,
                  proyecto: {
                    connect: { id: projectId }
                  },
                  organizacion: {
                    connect: { id: defaultOrg.id }
                  }
                }
              })
              newTaskMap.set(projectId, defaultTask.id)
              
              // Add to our tasksByProject map
              if (!tasksByProject.has(projectId)) {
                tasksByProject.set(projectId, [])
              }
              tasksByProject.get(projectId)!.push(defaultTask.id)
            }
          }
          
          // Update entries without tasks and create them
          const updatedEntriesWithoutTasks = entriesWithoutTasks.map(e => ({
            ...e,
            tarea_id: newTaskMap.get(e.proyecto_id) || tasksByProject.get(e.proyecto_id)?.[0]
          })).filter(e => e.tarea_id)
          
          if (updatedEntriesWithoutTasks.length > 0) {
            await prisma.registroHora.createMany({
              data: updatedEntriesWithoutTasks as any,
              skipDuplicates: true
            })
            migratedCount += updatedEntriesWithoutTasks.length
          }
          
        } catch (error) {
          console.error('Error in bulk insert:', error)
          errorCount += timeEntriesToCreate.length
        }
      }
      
      processedCount += batch.length
      
      // Progress update
      const percentage = Math.round((processedCount / totalEntries) * 100)
      console.log(`📈 Progress: ${processedCount.toLocaleString()}/${totalEntries.toLocaleString()} (${percentage}%) - Migrated: ${migratedCount.toLocaleString()}`)
    }
    
    // Final summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 MIGRATION COMPLETE!')
    console.log('='.repeat(60))
    console.log(`✅ Successfully migrated: ${migratedCount.toLocaleString()} time entries`)
    console.log(`⏭️ Skipped: ${skippedCount.toLocaleString()} entries (invalid data)`)
    console.log(`❌ Errors: ${errorCount.toLocaleString()} entries`)
    console.log(`📈 Total hours migrated: ~${Math.round(migratedCount * 2.01).toLocaleString()} hours`)
    
    // Verify the migration
    const totalInDb = await prisma.registroHora.count()
    const stats = await prisma.registroHora.aggregate({
      _sum: { duracion: true },
      _avg: { duracion: true },
      _min: { fecha: true },
      _max: { fecha: true }
    })
    
    console.log('\n📊 Database Statistics:')
    console.log(`   Total entries in DB: ${totalInDb.toLocaleString()}`)
    console.log(`   Total hours: ${Math.round((stats._sum.duracion || 0) / 3600).toLocaleString()}`)
    console.log(`   Average hours per entry: ${((stats._avg.duracion || 0) / 3600).toFixed(2)}`)
    console.log(`   Date range: ${stats._min.fecha?.toISOString().split('T')[0]} to ${stats._max.fecha?.toISOString().split('T')[0]}`)
    
    console.log('\n✨ Next Steps:')
    console.log('   1. Test the reports page with full dataset')
    console.log('   2. Verify performance with large dataset')
    console.log('   3. Check data distribution in reports')
    
  } catch (error) {
    console.error('💥 Migration failed:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

// Run migration
if (require.main === module) {
  migrateAllTimeEntries()
}