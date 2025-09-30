import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

interface MongoProject {
  _id: any
  nombre?: string
  slug?: string
  descripcion?: string
  estado?: string
  tipo?: string
  costo?: number
  valor_proyecto?: number
  moneda?: string
  horas_estimadas?: number
  horas_mensuales?: number
  cliente_id?: string
  equipo_id?: string
  organizacion_id?: string
  activo?: boolean
  created_at?: Date
  updated_at?: Date
}

function generateSlug(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim()
}

async function migrateProjectsFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check available collections
    const collections = await db.listCollections().toArray()
    console.log('📋 Available collections:')
    collections.forEach(col => console.log(`  - ${col.name}`))
    
    // Try different collection names for projects
    const possibleProjectCollections = ['projects', 'proyectos', 'project']
    let projectCollection = null
    
    for (const collectionName of possibleProjectCollections) {
      const exists = collections.find(col => col.name === collectionName)
      if (exists) {
        console.log(`\n✅ Found projects collection: ${collectionName}`)
        projectCollection = db.collection(collectionName)
        break
      }
    }
    
    if (!projectCollection) {
      console.log('\n❌ No projects collection found.')
      console.log('\n⚠️ No projects data found to migrate.')
      return
    }
    
    // Get project documents
    const mongoProjects = await projectCollection.find().toArray() as MongoProject[]
    console.log(`\n📊 Found ${mongoProjects.length} projects in MongoDB`)
    
    if (mongoProjects.length === 0) {
      console.log('⚠️ No projects found to migrate.')
      return
    }
    
    // Show sample project structure
    console.log('\n📝 Sample project document:')
    console.log(JSON.stringify(mongoProjects[0], null, 2))
    
    // Get the default organization ID from PostgreSQL
    const defaultOrg = await prisma.organizacion.findFirst({
      select: { id: true, nombre: true }
    })
    
    if (!defaultOrg) {
      console.log('❌ No organization found in PostgreSQL. Please create one first.')
      return
    }
    
    console.log(`\n🏢 Using organization: ${defaultOrg.nombre} (${defaultOrg.id})`)
    
    // Get existing clients for mapping
    const existingClients = await prisma.cliente.findMany({
      select: { id: true, nombre: true, razon_social: true }
    })
    console.log(`\n👥 Available clients for mapping: ${existingClients.length}`)
    
    // Get existing teams for mapping
    const existingTeams = await prisma.equipo.findMany({
      select: { id: true, nombre: true }
    })
    console.log(`🏢 Available teams for mapping: ${existingTeams.length}`)
    
    // Get existing projects in PostgreSQL to avoid duplicates
    const existingProjects = await prisma.proyecto.findMany({
      select: { nombre: true, slug: true }
    })
    const existingProjectNames = existingProjects.map(p => p.nombre.toLowerCase())
    const existingSlugs = existingProjects.map(p => p.slug.toLowerCase())
    
    console.log(`\n📋 Existing projects in PostgreSQL: ${existingProjects.length}`)
    
    let migratedCount = 0
    let skippedCount = 0
    let errorCount = 0
    
    for (const mongoProject of mongoProjects) {
      try {
        const projectName = mongoProject.nombre || `Project ${mongoProject._id}`
        
        // Skip if project already exists
        if (existingProjectNames.includes(projectName.toLowerCase())) {
          console.log(`⏭️ Skipping existing project: ${projectName}`)
          skippedCount++
          continue
        }
        
        // Generate unique slug
        let slug = mongoProject.slug || generateSlug(projectName)
        let slugCounter = 1
        while (existingSlugs.includes(slug.toLowerCase())) {
          slug = `${generateSlug(projectName)}-${slugCounter}`
          slugCounter++
        }
        
        // Find client by name mapping
        let clienteId: string | null = null
        if (mongoProject.cliente_id) {
          // Try to find client by name or ID
          const client = existingClients.find(c => 
            c.nombre.toLowerCase().includes(mongoProject.cliente_id?.toLowerCase() || '') ||
            c.razon_social?.toLowerCase().includes(mongoProject.cliente_id?.toLowerCase() || '') ||
            c.id === mongoProject.cliente_id
          )
          clienteId = client?.id || null
        }
        
        // Use first available client if no mapping found
        if (!clienteId && existingClients.length > 0) {
          clienteId = existingClients[0].id
          console.log(`   ⚠️ No client mapping found, using default: ${existingClients[0].nombre}`)
        }
        
        if (!clienteId) {
          console.log(`   ❌ No client available for project: ${projectName}`)
          errorCount++
          continue
        }
        
        // Find team by name mapping
        let equipoId: string | null = null
        if (mongoProject.equipo_id) {
          const team = existingTeams.find(t => 
            t.nombre.toLowerCase().includes(mongoProject.equipo_id?.toLowerCase() || '') ||
            t.id === mongoProject.equipo_id
          )
          equipoId = team?.id || null
        }
        
        // Create project in PostgreSQL
        const newProject = await prisma.proyecto.create({
          data: {
            nombre: projectName,
            slug: slug,
            descripcion: mongoProject.descripcion || `Proyecto migrado desde MongoDB - ${projectName}`,
            estado: mongoProject.estado || 'active',
            tipo: mongoProject.tipo || 'fixed',
            costo: mongoProject.costo || 0,
            valor_proyecto: mongoProject.valor_proyecto || 0,
            moneda: mongoProject.moneda || 'CLP',
            horas_estimadas: mongoProject.horas_estimadas || 0,
            horas_mensuales: mongoProject.horas_mensuales || 0,
            cliente_id: clienteId,
            equipo_id: equipoId,
            organizacion_id: defaultOrg.id,
            created_at: mongoProject.created_at || new Date(),
            updated_at: mongoProject.updated_at || new Date()
          }
        })
        
        console.log(`✅ Migrated project: ${projectName} (${newProject.id})`)
        console.log(`   📋 Slug: ${slug}`)
        console.log(`   👥 Client: ${existingClients.find(c => c.id === clienteId)?.nombre}`)
        if (equipoId) {
          console.log(`   🏢 Team: ${existingTeams.find(t => t.id === equipoId)?.nombre}`)
        }
        
        migratedCount++
        
        // Add to existing slugs to avoid duplicates in next iterations
        existingSlugs.push(slug.toLowerCase())
        
      } catch (error) {
        console.error(`❌ Error migrating project ${mongoProject.nombre || mongoProject._id}:`, error)
        errorCount++
      }
    }
    
    console.log(`\n📈 Migration Summary:`)
    console.log(`   ✅ Migrated: ${migratedCount} projects`)
    console.log(`   ⏭️ Skipped: ${skippedCount} projects`)
    console.log(`   ❌ Errors: ${errorCount} projects`)
    console.log(`   📊 Total processed: ${migratedCount + skippedCount + errorCount}`)
    
    if (migratedCount > 0) {
      console.log(`\n🎉 Projects migration completed successfully!`)
      console.log(`\n💡 Next steps:`)
      console.log(`   1. Assign project members if needed`)
      console.log(`   2. Verify project data in the UI`)
      console.log(`   3. Test project-client relationships`)
      console.log(`   4. Review project statuses and types`)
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
  migrateProjectsFromMongo()
}