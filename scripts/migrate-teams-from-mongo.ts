import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

interface MongoTeam {
  _id: any
  nombre?: string
  descripcion?: string
  lider_id?: string
  manager_id?: string
  miembros?: string[]
  activo?: boolean
  organizacion_id?: string
  created_at?: Date
  updated_at?: Date
}

async function migrateTeamsFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check available collections
    const collections = await db.listCollections().toArray()
    console.log('📋 Available collections:')
    collections.forEach(col => console.log(`  - ${col.name}`))
    
    // Try different collection names for teams
    const possibleTeamCollections = ['teams', 'equipos', 'groups', 'team']
    let teamCollection = null
    
    for (const collectionName of possibleTeamCollections) {
      const exists = collections.find(col => col.name === collectionName)
      if (exists) {
        console.log(`\n✅ Found teams collection: ${collectionName}`)
        teamCollection = db.collection(collectionName)
        break
      }
    }
    
    if (!teamCollection) {
      console.log('\n❌ No teams collection found. Trying sample documents from users collection...')
      
      // Check if users collection has team-related data
      const usersCollection = db.collection('users')
      const sampleUsers = await usersCollection.find().limit(5).toArray()
      console.log('\n📝 Sample user documents:')
      sampleUsers.forEach((user, index) => {
        console.log(`${index + 1}. ${JSON.stringify(user, null, 2)}`)
      })
      
      console.log('\n⚠️ No teams data found to migrate.')
      return
    }
    
    // Get team documents
    const mongoTeams = await teamCollection.find().toArray() as MongoTeam[]
    console.log(`\n📊 Found ${mongoTeams.length} teams in MongoDB`)
    
    if (mongoTeams.length === 0) {
      console.log('⚠️ No teams found to migrate.')
      return
    }
    
    // Show sample team structure
    console.log('\n📝 Sample team document:')
    console.log(JSON.stringify(mongoTeams[0], null, 2))
    
    // Get the default organization ID from PostgreSQL
    const defaultOrg = await prisma.organizacion.findFirst({
      select: { id: true, nombre: true }
    })
    
    if (!defaultOrg) {
      console.log('❌ No organization found in PostgreSQL. Please create one first.')
      return
    }
    
    console.log(`\n🏢 Using organization: ${defaultOrg.nombre} (${defaultOrg.id})`)
    
    // Get existing teams in PostgreSQL to avoid duplicates
    const existingTeams = await prisma.equipo.findMany({
      select: { nombre: true }
    })
    const existingTeamNames = existingTeams.map(t => t.nombre.toLowerCase())
    
    console.log(`\n📋 Existing teams in PostgreSQL: ${existingTeams.length}`)
    
    let migratedCount = 0
    let skippedCount = 0
    let errorCount = 0
    
    for (const mongoTeam of mongoTeams) {
      try {
        const teamName = mongoTeam.nombre || (mongoTeam as any).name || `Team ${mongoTeam._id}`
        
        // Skip if team already exists
        if (existingTeamNames.includes(teamName.toLowerCase())) {
          console.log(`⏭️ Skipping existing team: ${teamName}`)
          skippedCount++
          continue
        }
        
        // Find team leader and manager by mapping MongoDB user IDs to PostgreSQL
        let liderId: string | null = null
        let managerId: string | null = null
        
        if (mongoTeam.lider_id) {
          const lider = await prisma.usuario.findFirst({
            where: { 
              OR: [
                { email: { contains: mongoTeam.lider_id } },
                // Add more mapping logic if needed
              ]
            },
            select: { id: true }
          })
          liderId = lider?.id || null
        }
        
        if (mongoTeam.manager_id) {
          const manager = await prisma.usuario.findFirst({
            where: { 
              OR: [
                { email: { contains: mongoTeam.manager_id } },
                // Add more mapping logic if needed
              ]
            },
            select: { id: true }
          })
          managerId = manager?.id || null
        }
        
        // Create team in PostgreSQL
        const newTeam = await prisma.equipo.create({
          data: {
            nombre: teamName,
            descripcion: mongoTeam.descripcion || `Equipo migrado desde MongoDB - ${teamName}`,
            lider_id: liderId,
            manager_id: managerId,
            organizacion_id: defaultOrg.id,
            activo: mongoTeam.activo !== false, // Default to true if not specified
            created_at: mongoTeam.created_at || new Date(),
            updated_at: mongoTeam.updated_at || new Date()
          }
        })
        
        console.log(`✅ Migrated team: ${teamName} (${newTeam.id})`)
        migratedCount++
        
        // TODO: Add team members if miembros array exists
        if (mongoTeam.miembros && mongoTeam.miembros.length > 0) {
          console.log(`   👥 Team has ${mongoTeam.miembros.length} members (member migration not implemented yet)`)
        }
        
      } catch (error) {
        console.error(`❌ Error migrating team ${mongoTeam.nombre || mongoTeam._id}:`, error)
        errorCount++
      }
    }
    
    console.log(`\n📈 Migration Summary:`)
    console.log(`   ✅ Migrated: ${migratedCount} teams`)
    console.log(`   ⏭️ Skipped: ${skippedCount} teams`)
    console.log(`   ❌ Errors: ${errorCount} teams`)
    console.log(`   📊 Total processed: ${migratedCount + skippedCount + errorCount}`)
    
    if (migratedCount > 0) {
      console.log(`\n🎉 Teams migration completed successfully!`)
      console.log(`\n💡 Next steps:`)
      console.log(`   1. Run team member assignments`)
      console.log(`   2. Verify team data in the UI`)
      console.log(`   3. Test team-based access control`)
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
  migrateTeamsFromMongo()
}