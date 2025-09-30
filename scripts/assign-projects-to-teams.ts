import { prisma } from '../lib/prisma'

async function assignProjectsToTeams() {
  try {
    console.log('🔄 Assigning projects to teams...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all projects without teams
    const projects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        equipo_id: null
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    // Get all teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Found ${projects.length} projects without teams`)
    console.log(`📊 Found ${teams.length} teams available`)
    
    if (projects.length === 0) {
      console.log('✅ All projects already have team assignments!')
      return
    }
    
    // Strategy: Distribute projects across teams based on different criteria
    const assignments = []
    
    // Calculate projects per team
    const projectsPerTeam = Math.ceil(projects.length / teams.length)
    console.log(`📊 Target: ~${projectsPerTeam} projects per team\n`)
    
    let projectIndex = 0
    
    for (const team of teams) {
      const projectsForThisTeam = projects.slice(projectIndex, projectIndex + projectsPerTeam)
      
      console.log(`🏢 Assigning to ${team.nombre} (${projectsForThisTeam.length} projects):`)
      
      for (const project of projectsForThisTeam) {
        assignments.push({
          projectId: project.id,
          projectName: project.nombre,
          teamId: team.id,
          teamName: team.nombre,
          clientName: project.cliente?.nombre || 'No client'
        })
        
        console.log(`  - "${project.nombre.substring(0, 50)}..." (${project.cliente?.nombre || 'No client'})`)
      }
      
      projectIndex += projectsPerTeam
      console.log()
    }
    
    console.log(`📊 Total assignments planned: ${assignments.length}`)
    console.log('\n🔄 Applying assignments...\n')
    
    let successCount = 0
    
    for (const assignment of assignments) {
      try {
        await prisma.proyecto.update({
          where: { id: assignment.projectId },
          data: { equipo_id: assignment.teamId }
        })
        
        console.log(`✅ "${assignment.projectName.substring(0, 40)}..." → ${assignment.teamName}`)
        successCount++
        
      } catch (error) {
        console.error(`❌ Error assigning project ${assignment.projectId}:`, error)
      }
    }
    
    // Show final distribution
    console.log(`\n📊 Assignment Results:`)
    console.log(`✅ Successfully assigned: ${successCount} projects`)
    console.log(`❌ Failed assignments: ${assignments.length - successCount}`)
    
    // Show updated team project counts
    console.log('\n🏢 Updated team project distribution:')
    const updatedTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: { select: { proyectos: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    updatedTeams.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.proyectos} projects`)
    })
    
    console.log('\n✅ Project-team assignment complete!')
    
  } catch (error) {
    console.error('❌ Error assigning projects to teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

assignProjectsToTeams()