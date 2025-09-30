import { MongoClient } from 'mongodb'

const MONGODB_URI = 'mongodb://localhost:27017'
const DATABASE_NAME = 'timetracker_legacy'

async function analyzeMongoStructure() {
  const mongoClient = new MongoClient(MONGODB_URI)

  try {
    await mongoClient.connect()
    console.log('Connected to MongoDB')

    const db = mongoClient.db(DATABASE_NAME)

    // Get sample projects
    const projects = await db.collection('projects').find({}).limit(10).toArray()

    console.log('\n🔍 MongoDB Project Structure Analysis:')
    console.log('=====================================')

    // Check first project structure
    if (projects.length > 0) {
      console.log('\nFirst project keys:')
      console.log(Object.keys(projects[0]))

      console.log('\n📝 Sample projects with full structure:')
      projects.slice(0, 3).forEach((p, i) => {
        console.log(`\n--- Project ${i + 1} ---`)
        console.log(JSON.stringify(p, null, 2))
      })
    }

    // Check teams collection
    const teams = await db.collection('teams').find({}).toArray()
    console.log(`\n📊 Teams in MongoDB: ${teams.length}`)
    if (teams.length > 0) {
      console.log('Team names:')
      teams.forEach(t => {
        console.log(`  - ${t.name || t.nombre}: ID=${t._id}`)
      })
    }

    // Check if there's a project_teams collection
    const collections = await db.listCollections().toArray()
    console.log('\n📚 Available collections:')
    collections.forEach(c => console.log(`  - ${c.name}`))

    // Check for team references in projects
    const projectsWithTeamRef = await db.collection('projects').find({
      $or: [
        { team: { $exists: true } },
        { teamId: { $exists: true } },
        { team_id: { $exists: true } },
        { equipo: { $exists: true } },
        { equipo_id: { $exists: true } }
      ]
    }).toArray()

    console.log(`\n🔗 Projects with team references: ${projectsWithTeamRef.length}`)
    if (projectsWithTeamRef.length > 0) {
      console.log('Sample team references:')
      projectsWithTeamRef.slice(0, 5).forEach(p => {
        const teamRef = p.team || p.teamId || p.team_id || p.equipo || p.equipo_id
        console.log(`  - ${p.name || p.nombre}: ${JSON.stringify(teamRef)}`)
      })
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await mongoClient.close()
  }
}

analyzeMongoStructure().catch(console.error)