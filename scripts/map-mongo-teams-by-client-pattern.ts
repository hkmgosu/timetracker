import { prisma } from '../lib/prisma'
import { MongoClient } from 'mongodb'

async function mapMongoTeamsByClientPattern() {
  let mongoClient: MongoClient | null = null
  
  try {
    console.log('🔍 Mapping project teams based on MongoDB client patterns...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Connect to MongoDB
    const mongoUrl = 'mongodb://localhost:27017'
    mongoClient = new MongoClient(mongoUrl)
    await mongoClient.connect()
    const mongoDb = mongoClient.db('timetracker_legacy')
    
    // Get MongoDB projects and clients
    const mongoProjects = await mongoDb.collection('projects').find({}).toArray()
    const mongoClients = await mongoDb.collection('enterprises').find({}).toArray()
    const mongoTeams = await mongoDb.collection('teams').find({}).toArray()
    
    console.log(`📊 MongoDB: ${mongoProjects.length} projects, ${mongoClients.length} clients, ${mongoTeams.length} teams`)
    
    // Create team mapping
    const teamNameMapping = new Map([
      ['Team 65d8f9ae7c81e32ece50dea6', 'Startups'],
      ['Team 65e1fc312bfe60d43ac17991', 'Gladiadores'], 
      ['Team 65e1fc3d2bfe60d43ac17993', 'R-Solver'],
      ['Team 65e1fc472bfe60d43ac17995', 'Supercampeones'],
      ['Team 66d868af4091e38d4156f413', 'Diseño']
    ])
    
    // Get PostgreSQL teams
    const pgTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId }
    })
    const pgTeamsByName = new Map()
    pgTeams.forEach(team => pgTeamsByName.set(team.nombre, team))
    
    // Analyze team patterns by client
    console.log('🔍 Analyzing MongoDB team-client patterns:')
    const clientTeamPatterns = new Map()
    
    for (const project of mongoProjects) {
      if (project.team && project.client) {
        const mongoTeam = mongoTeams.find(t => t._id.toString() === project.team)
        const mongoClient = mongoClients.find(c => c._id.toString() === project.client)
        
        if (mongoTeam && mongoClient) {
          const teamName = teamNameMapping.get(mongoTeam.name) || mongoTeam.name
          const clientName = mongoClient.name
          
          if (!clientTeamPatterns.has(clientName)) {
            clientTeamPatterns.set(clientName, new Map())
          }
          
          const clientTeams = clientTeamPatterns.get(clientName)
          clientTeams.set(teamName, (clientTeams.get(teamName) || 0) + 1)
        }
      }
    }
    
    console.log('\n📊 Client-Team patterns from MongoDB:')
    clientTeamPatterns.forEach((teams, clientName) => {
      console.log(`\n🏢 ${clientName}:`)
      teams.forEach((count, teamName) => {
        console.log(`  - ${teamName}: ${count} projects`)
      })
    })
    
    // Now apply this pattern to PostgreSQL projects
    console.log('\n🔄 Applying patterns to PostgreSQL projects...')
    
    const pgProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } }
      }
    })
    
    let updatedCount = 0
    
    for (const pgProject of pgProjects) {
      const clientName = pgProject.cliente?.nombre
      
      if (clientName && clientTeamPatterns.has(clientName)) {
        const clientTeams = clientTeamPatterns.get(clientName)
        
        // Get the team with most projects for this client
        let bestTeam = null
        let maxProjects = 0
        
        clientTeams.forEach((count, teamName) => {
          if (count > maxProjects) {
            maxProjects = count
            bestTeam = teamName
          }
        })
        
        if (bestTeam && pgTeamsByName.has(bestTeam)) {
          const pgTeam = pgTeamsByName.get(bestTeam)
          
          try {
            await prisma.proyecto.update({
              where: { id: pgProject.id },
              data: { equipo_id: pgTeam.id }
            })
            
            console.log(`✅ "${pgProject.nombre.substring(0, 40)}..." (${clientName}) → ${bestTeam}`)
            updatedCount++
            
          } catch (error) {
            console.error(`❌ Error updating project:`, error)
          }
        }
      }
    }
    
    console.log(`\n📊 Applied ${updatedCount} team assignments based on MongoDB client patterns`)
    
    // Show final distribution
    const finalCounts = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: { select: { proyectos: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log('\n🏢 Final team distribution (based on REAL MongoDB patterns):')
    finalCounts.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.proyectos} projects`)
    })
    
  } catch (error) {
    console.error('❌ Error mapping teams:', error)
  } finally {
    if (mongoClient) {
      await mongoClient.close()
    }
    await prisma.$disconnect()
  }
}

mapMongoTeamsByClientPattern()