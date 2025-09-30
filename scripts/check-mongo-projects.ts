import { MongoClient } from 'mongodb'
import { PrismaClient } from '@prisma/client'

const MONGODB_URI = 'mongodb://localhost:27017'
const DATABASE_NAME = 'timetracker_legacy'

async function checkMongoProjects() {
  const mongoClient = new MongoClient(MONGODB_URI)
  const prisma = new PrismaClient()

  try {
    await mongoClient.connect()
    console.log('Connected to MongoDB')

    const db = mongoClient.db(DATABASE_NAME)

    // Get MongoDB projects
    const mongoProjects = await db.collection('projects').find({}).toArray()
    console.log(`\n📊 MongoDB Projects: ${mongoProjects.length} total`)

    // Get PostgreSQL projects
    const pgProjects = await prisma.proyecto.findMany({
      include: {
        equipo: true,
        cliente: true,
      }
    })
    console.log(`📊 PostgreSQL Projects: ${pgProjects.length} total`)

    // Analyze team assignments
    const projectsWithTeam = pgProjects.filter(p => p.equipo_id !== null)
    const projectsWithoutTeam = pgProjects.filter(p => p.equipo_id === null)

    console.log(`\n✅ Projects WITH team: ${projectsWithTeam.length}`)
    console.log(`❌ Projects WITHOUT team: ${projectsWithoutTeam.length}`)

    // Check MongoDB team relationships
    console.log('\n🔍 Checking MongoDB team data...')
    const mongoProjectsWithTeam = mongoProjects.filter(p => p.teamId || p.team_id || p.equipo_id)
    console.log(`MongoDB projects with team reference: ${mongoProjectsWithTeam.length}`)

    // Sample MongoDB projects
    console.log('\n📝 Sample MongoDB projects (first 5):')
    mongoProjects.slice(0, 5).forEach(p => {
      console.log(`  - ${p.name || p.nombre}: team=${p.teamId || p.team_id || p.equipo_id || 'NONE'}, client=${p.clientId || p.cliente_id || 'NONE'}`)
    })

    // Check client relationships
    const pgProjectsWithClient = pgProjects.filter(p => p.cliente_id !== null)
    console.log(`\n✅ Projects WITH client: ${pgProjectsWithClient.length}`)
    console.log(`❌ Projects WITHOUT client: ${pgProjects.filter(p => p.cliente_id === null).length}`)

    // List projects without team
    if (projectsWithoutTeam.length > 0) {
      console.log('\n⚠️  Projects missing team assignment (first 10):')
      projectsWithoutTeam.slice(0, 10).forEach(p => {
        console.log(`  - ID: ${p.id}`)
        console.log(`    Name: ${p.nombre}`)
        console.log(`    Client: ${p.cliente?.razon_social || p.cliente?.nombre || 'NO CLIENT'}`)
      })
    }

    // Check team distribution
    console.log('\n📊 Team distribution in PostgreSQL:')
    const teamCounts = new Map()
    projectsWithTeam.forEach(p => {
      const teamName = p.equipo?.nombre || 'Unknown'
      teamCounts.set(teamName, (teamCounts.get(teamName) || 0) + 1)
    })
    teamCounts.forEach((count, team) => {
      console.log(`  ${team}: ${count} projects`)
    })

    // Check if we need to update team assignments from MongoDB
    if (mongoProjectsWithTeam.length > projectsWithTeam.length) {
      console.log('\n⚠️  MongoDB has more team assignments than PostgreSQL!')
      console.log('Consider running team assignment migration.')
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

checkMongoProjects().catch(console.error)