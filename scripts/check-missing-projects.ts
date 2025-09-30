import { MongoClient } from 'mongodb'
import { PrismaClient } from '@prisma/client'

const MONGODB_URI = 'mongodb://localhost:27017'
const DATABASE_NAME = 'timetracker_legacy'

async function checkMissingProjects() {
  const mongoClient = new MongoClient(MONGODB_URI)
  const prisma = new PrismaClient()

  try {
    await mongoClient.connect()
    console.log('Connected to MongoDB')

    const db = mongoClient.db(DATABASE_NAME)

    // Get all MongoDB projects
    const mongoProjects = await db.collection('projects').find({}).toArray()
    console.log(`📊 MongoDB Projects: ${mongoProjects.length}`)

    // Get all PostgreSQL projects
    const pgProjects = await prisma.proyecto.findMany()
    console.log(`📊 PostgreSQL Projects: ${pgProjects.length}`)

    // Find projects in MongoDB but not in PostgreSQL
    const pgProjectNames = new Set(pgProjects.map(p => p.nombre.toLowerCase()))
    const missingProjects = []

    for (const mongoProject of mongoProjects) {
      const projectName = (mongoProject.name || mongoProject.nombre || '').toLowerCase()
      if (projectName && !pgProjectNames.has(projectName)) {
        missingProjects.push(mongoProject)
      }
    }

    console.log(`\n⚠️  Projects in MongoDB but NOT in PostgreSQL: ${missingProjects.length}`)

    if (missingProjects.length > 0) {
      console.log('\n📝 Missing projects:')
      missingProjects.forEach(p => {
        console.log(`  - ${p.name || p.nombre}`)
        console.log(`    Status: ${p.status}`)
        console.log(`    Type: ${p.type}`)
        console.log(`    Team: ${p.team || 'NO TEAM'}`)
        console.log(`    Client: ${p.client || 'NO CLIENT'}`)
        console.log('')
      })
    }

    // Check for extra projects in PostgreSQL not in MongoDB
    const mongoProjectNames = new Set(mongoProjects.map(p => (p.name || p.nombre || '').toLowerCase()))
    const extraProjects = pgProjects.filter(p => !mongoProjectNames.has(p.nombre.toLowerCase()))

    console.log(`\n📊 Projects in PostgreSQL but NOT in MongoDB: ${extraProjects.length}`)
    if (extraProjects.length > 0) {
      console.log('\n📝 Extra projects in PostgreSQL (first 10):')
      extraProjects.slice(0, 10).forEach(p => {
        console.log(`  - ${p.nombre}`)
      })
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

checkMissingProjects().catch(console.error)