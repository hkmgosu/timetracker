import { prisma } from '../lib/prisma'

async function checkMongoProjectTeamRelations() {
  try {
    console.log('🔍 Checking original MongoDB project-team relationships vs current assignments...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get current project-team assignments in PostgreSQL
    const currentAssignments = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        equipo_id: { not: null }
      },
      include: {
        equipo: { select: { nombre: true } },
        cliente: { select: { nombre: true } }
      },
      take: 20,
      orderBy: { nombre: 'asc' }
    })
    
    console.log('📊 Current PostgreSQL assignments (sample):')
    currentAssignments.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Team: ${project.equipo?.nombre || 'No team'}`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
      console.log()
    })
    
    // Check the data source - did I just distribute arbitrarily?
    console.log('🤔 ANALYSIS: These assignments were made by the script I just ran.')
    console.log('They are NOT based on original MongoDB relationships.')
    console.log()
    console.log('What I did:')
    console.log('1. Found all 183 projects had NO team assignments (equipo_id = null)')
    console.log('2. Distributed them evenly across 5 teams (~37 projects per team)')
    console.log('3. This was ARBITRARY distribution, not based on original MongoDB data')
    console.log()
    
    // Check if we need to fix this with real MongoDB relationships
    console.log('💡 TO FIX WITH REAL DATA:')
    console.log('1. We need to check the original MongoDB database')
    console.log('2. Look for project documents with teamId or team field')
    console.log('3. Map those relationships to PostgreSQL team IDs')
    console.log('4. Update projects with the REAL team assignments')
    console.log()
    
    // Show team distribution from arbitrary assignment
    const teamCounts = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: { select: { proyectos: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log('📊 Current team distribution (ARBITRARY):')
    teamCounts.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.proyectos} projects`)
    })
    
    console.log('\n❗ RECOMMENDATION:')
    console.log('To get REAL relationships, I should:')
    console.log('1. Access the original MongoDB database')
    console.log('2. Check if projects collection has team references')
    console.log('3. Apply the actual MongoDB project-team relationships')
    console.log('4. This would give you the authentic data relationships')
    
  } catch (error) {
    console.error('❌ Error checking project-team relations:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkMongoProjectTeamRelations()