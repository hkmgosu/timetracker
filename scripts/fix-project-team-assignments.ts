import { MongoClient, ObjectId } from 'mongodb'
import { PrismaClient } from '@prisma/client'

const MONGODB_URI = 'mongodb://localhost:27017'
const DATABASE_NAME = 'timetracker_legacy'

async function fixProjectTeamAssignments() {
  const mongoClient = new MongoClient(MONGODB_URI)
  const prisma = new PrismaClient()

  try {
    await mongoClient.connect()
    console.log('Connected to MongoDB')

    const db = mongoClient.db(DATABASE_NAME)

    // Get MongoDB teams mapping
    const mongoTeams = await db.collection('teams').find({}).toArray()
    const teamMapping = new Map()

    // Get PostgreSQL teams
    const pgTeams = await prisma.equipo.findMany()

    // Create mapping from MongoDB team ID to PostgreSQL team ID
    mongoTeams.forEach(mongoTeam => {
      const pgTeam = pgTeams.find(t =>
        t.nombre.toLowerCase() === (mongoTeam.name || mongoTeam.nombre || '').toLowerCase()
      )
      if (pgTeam) {
        teamMapping.set(mongoTeam._id.toString(), pgTeam.id)
        console.log(`Team mapping: ${mongoTeam.name} -> ${pgTeam.nombre} (${pgTeam.id})`)
      }
    })

    // Get all MongoDB projects with team references
    const mongoProjects = await db.collection('projects').find({
      team: { $exists: true }
    }).toArray()

    console.log(`\n📊 Found ${mongoProjects.length} MongoDB projects with team assignments`)

    // Get PostgreSQL projects
    const pgProjects = await prisma.proyecto.findMany({
      include: {
        cliente: true,
        equipo: true
      }
    })

    let updated = 0
    let notFound = 0
    let alreadyAssigned = 0

    for (const mongoProject of mongoProjects) {
      // Find matching PostgreSQL project by name
      const pgProject = pgProjects.find(p =>
        p.nombre.toLowerCase() === (mongoProject.name || mongoProject.nombre || '').toLowerCase()
      )

      if (pgProject) {
        if (pgProject.equipo_id) {
          alreadyAssigned++
          console.log(`✓ Project "${pgProject.nombre}" already has team: ${pgProject.equipo?.nombre}`)
        } else if (mongoProject.team) {
          // Get PostgreSQL team ID from mapping
          const pgTeamId = teamMapping.get(mongoProject.team.toString())

          if (pgTeamId) {
            // Update project with team assignment
            await prisma.proyecto.update({
              where: { id: pgProject.id },
              data: { equipo_id: pgTeamId }
            })

            const teamName = pgTeams.find(t => t.id === pgTeamId)?.nombre
            console.log(`✅ Updated project "${pgProject.nombre}" with team: ${teamName}`)
            updated++
          } else {
            console.log(`⚠️  No team mapping found for MongoDB team: ${mongoProject.team}`)
          }
        } else {
          console.log(`⚠️  Project "${pgProject.nombre}" has no team in MongoDB`)
        }
      } else {
        notFound++
        console.log(`❌ Project not found in PostgreSQL: "${mongoProject.name}"`)
      }
    }

    // Check for remaining projects without teams
    const finalCheck = await prisma.proyecto.count({
      where: { equipo_id: null }
    })

    console.log('\n📊 Final Results:')
    console.log(`✅ Projects updated with team: ${updated}`)
    console.log(`✓ Projects already had team: ${alreadyAssigned}`)
    console.log(`❌ Projects not found in PostgreSQL: ${notFound}`)
    console.log(`⚠️  Remaining projects without team: ${finalCheck}`)

    // List remaining projects without team
    if (finalCheck > 0) {
      const remaining = await prisma.proyecto.findMany({
        where: { equipo_id: null },
        include: { cliente: true },
        take: 10
      })

      console.log('\n📝 Sample projects still without team:')
      remaining.forEach(p => {
        console.log(`  - ${p.nombre} (Client: ${p.cliente?.razon_social || p.cliente?.nombre || 'Unknown'})`)
      })

      console.log('\n💡 These projects may need manual team assignment or were not in MongoDB.')
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

fixProjectTeamAssignments().catch(console.error)