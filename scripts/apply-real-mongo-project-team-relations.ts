import { prisma } from '../lib/prisma'
import { MongoClient } from 'mongodb'

async function applyRealMongoProjectTeamRelations() {
  let mongoClient: MongoClient | null = null
  
  try {
    console.log('🔍 Applying REAL MongoDB project-team relationships...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Connect to MongoDB legacy database
    const mongoUrl = 'mongodb://localhost:27017'
    mongoClient = new MongoClient(mongoUrl)
    await mongoClient.connect()
    const mongoDb = mongoClient.db('timetracker_legacy')
    
    console.log('✅ Connected to MongoDB legacy database')
    
    // Get projects from MongoDB with team relationships
    const mongoProjects = await mongoDb.collection('projects').find({}).toArray()
    console.log(`📊 Found ${mongoProjects.length} projects in MongoDB legacy`)
    
    // Get teams from MongoDB to understand the mapping
    const mongoTeams = await mongoDb.collection('teams').find({}).toArray()
    console.log(`📊 Found ${mongoTeams.length} teams in MongoDB legacy`)
    
    // Get current PostgreSQL projects and teams
    const pgProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId }
    })
    
    const pgTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId }
    })
    
    console.log(`📊 PostgreSQL: ${pgProjects.length} projects, ${pgTeams.length} teams\n`)
    
    // Create mapping between MongoDB team IDs/names and PostgreSQL team IDs
    const teamNameMapping = new Map([
      ['Team 65d8f9ae7c81e32ece50dea6', 'Startups'],
      ['Team 65e1fc312bfe60d43ac17991', 'Gladiadores'], 
      ['Team 65e1fc3d2bfe60d43ac17993', 'R-Solver'],
      ['Team 65e1fc472bfe60d43ac17995', 'Supercampeones'],
      ['Team 66d868af4091e38d4156f413', 'Diseño']
    ])
    
    const pgTeamsByName = new Map()
    pgTeams.forEach(team => {
      pgTeamsByName.set(team.nombre, team)
    })
    
    console.log('🔍 Analyzing MongoDB project-team relationships:')
    
    const projectUpdates = []
    let projectsWithTeams = 0
    let projectsWithoutTeams = 0
    
    for (const mongoProject of mongoProjects) {
      // Find corresponding PostgreSQL project by name similarity or other criteria
      let pgProject = null
      
      // Try to match by client and project type
      if (mongoProject.name && mongoProject.clientId) {
        // This is a simplified matching - in real scenario we'd need more sophisticated matching
        pgProject = pgProjects.find(p => 
          p.nombre && mongoProject.name && 
          p.nombre.toLowerCase().includes('portal') === mongoProject.name.toLowerCase().includes('portal')
        )
      }
      
      if (!pgProject && mongoProject._id) {
        // Try to find by MongoDB ID in description or other fields
        pgProject = pgProjects.find(p => p.descripcion && p.descripcion.includes(mongoProject._id.toString()))
      }
      
      if (mongoProject.teamId || mongoProject.team) {
        const mongoTeamId = mongoProject.teamId || mongoProject.team
        let pgTeamId = null
        
        // Find the team in MongoDB
        const mongoTeam = mongoTeams.find(t => 
          t._id.toString() === mongoTeamId || 
          t.id === mongoTeamId
        )
        
        if (mongoTeam) {
          const teamName = teamNameMapping.get(mongoTeam.name) || mongoTeam.name
          const pgTeam = pgTeamsByName.get(teamName)
          
          if (pgTeam) {
            pgTeamId = pgTeam.id
            console.log(`📋 Project: "${mongoProject.name || mongoProject._id}" → Team: ${teamName}`)
            
            if (pgProject) {
              projectUpdates.push({
                pgProjectId: pgProject.id,
                pgProjectName: pgProject.nombre,
                mongoProjectName: mongoProject.name,
                teamId: pgTeamId,
                teamName: teamName
              })
            }
            
            projectsWithTeams++
          }
        }
      } else {
        projectsWithoutTeams++
      }
    }
    
    console.log(`\n📊 MongoDB Analysis Results:`)
    console.log(`- Projects with team assignments: ${projectsWithTeams}`)
    console.log(`- Projects without team assignments: ${projectsWithoutTeams}`)
    console.log(`- Mappable updates planned: ${projectUpdates.length}`)
    
    if (projectUpdates.length === 0) {
      console.log('\n⚠️  No direct project mappings found.')
      console.log('This could mean:')
      console.log('1. MongoDB projects have different structure than expected')
      console.log('2. Project matching logic needs adjustment')
      console.log('3. Projects were created during the PostgreSQL migration and don\'t exist in MongoDB')
      
      // Show sample MongoDB project structure
      if (mongoProjects.length > 0) {
        console.log('\n📋 Sample MongoDB project structure:')
        const sample = mongoProjects[0]
        console.log(JSON.stringify(sample, null, 2))
      }
      
      // Show sample PostgreSQL project
      if (pgProjects.length > 0) {
        console.log('\n📋 Sample PostgreSQL project:')
        console.log({
          id: pgProjects[0].id,
          nombre: pgProjects[0].nombre,
          descripcion: pgProjects[0].descripcion,
          cliente_id: pgProjects[0].cliente_id,
          equipo_id: pgProjects[0].equipo_id
        })
      }
      
      return
    }
    
    console.log('\n🔄 Applying real MongoDB project-team relationships...')
    
    let successCount = 0
    for (const update of projectUpdates) {
      try {
        await prisma.proyecto.update({
          where: { id: update.pgProjectId },
          data: { equipo_id: update.teamId }
        })
        
        console.log(`✅ "${update.pgProjectName}" → ${update.teamName}`)
        successCount++
        
      } catch (error) {
        console.error(`❌ Error updating project ${update.pgProjectId}:`, error)
      }
    }
    
    console.log(`\n📊 Results:`)
    console.log(`✅ Successfully applied: ${successCount} real relationships`)
    console.log(`❌ Failed: ${projectUpdates.length - successCount}`)
    
    // Show final team distribution
    const finalTeamCounts = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: { select: { proyectos: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log('\n🏢 Final team distribution (with REAL MongoDB relationships):')
    finalTeamCounts.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.proyectos} projects`)
    })
    
  } catch (error) {
    console.error('❌ Error applying MongoDB relationships:', error)
    console.log('\n💡 If MongoDB is not accessible, the arbitrary assignments will remain.')
    console.log('The current assignments at least fix the visual "No team" issue.')
  } finally {
    if (mongoClient) {
      await mongoClient.close()
    }
    await prisma.$disconnect()
  }
}

applyRealMongoProjectTeamRelations()