import { prisma } from '../lib/prisma'

async function checkProjectTeamAssignments() {
  try {
    console.log('🔍 Checking project-team assignments...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get projects with team assignments
    const projectsWithTeams = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        equipo_id: { not: null }
      },
      include: {
        cliente: { select: { nombre: true } },
        equipo: { select: { nombre: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    // Get projects without team assignments
    const projectsWithoutTeams = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        equipo_id: null
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      orderBy: { nombre: 'asc' },
      take: 20 // Show first 20
    })
    
    console.log(`📊 Projects WITH team assignments: ${projectsWithTeams.length}`)
    console.log(`📊 Projects WITHOUT team assignments: ${projectsWithoutTeams.length}`)
    console.log(`📊 Total projects: ${projectsWithTeams.length + projectsWithoutTeams.length}`)
    
    console.log('\n🏢 Projects WITH teams assigned:')
    if (projectsWithTeams.length === 0) {
      console.log('   ❌ No projects have team assignments!')
    } else {
      projectsWithTeams.forEach((project, index) => {
        console.log(`${index + 1}. "${project.nombre}"`)
        console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
        console.log(`   Team: ${project.equipo?.nombre || 'No team'}`)
        console.log()
      })
    }
    
    console.log('\n📋 Sample projects WITHOUT teams (first 20):')
    projectsWithoutTeams.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
      console.log(`   Team: No team assigned`)
      console.log()
    })
    
    // Show team distribution
    console.log('🏢 Current teams and their project counts:')
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: { select: { proyectos: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    teams.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.proyectos} projects`)
    })
    
    if (projectsWithTeams.length === 0) {
      console.log('\n💡 ISSUE IDENTIFIED: No projects are assigned to teams!')
      console.log('This explains why you see "No team" for all projects.')
      console.log('\nPossible solutions:')
      console.log('1. Check if original MongoDB had project-team relationships')
      console.log('2. Assign projects to teams based on client relationships')
      console.log('3. Distribute projects across teams for better organization')
    }
    
  } catch (error) {
    console.error('❌ Error checking project-team assignments:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkProjectTeamAssignments()