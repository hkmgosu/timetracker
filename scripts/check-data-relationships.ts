import { prisma } from '../lib/prisma'

async function checkRelationships() {
  try {
    console.log('🔍 Checking client-project-team relationships...\n')
    
    // Check total counts first
    const totalProjects = await prisma.proyecto.count()
    const totalClients = await prisma.cliente.count()
    const totalTeams = await prisma.equipo.count()
    
    console.log('📊 Data Overview:')
    console.log(`   Total Clients: ${totalClients}`)
    console.log(`   Total Teams: ${totalTeams}`)
    console.log(`   Total Projects: ${totalProjects}`)
    console.log()
    
    // Sample projects with their relationships
    const sampleProjects = await prisma.proyecto.findMany({
      include: {
        cliente: { select: { nombre: true, razon_social: true } },
        equipo: { select: { nombre: true } }
      },
      take: 10
    })
    
    console.log('📋 Sample Projects with Relationships:')
    sampleProjects.forEach((project, index) => {
      const clientName = project.cliente?.razon_social || project.cliente?.nombre
      const teamName = project.equipo?.nombre || 'No team assigned'
      console.log(`  ${index + 1}. "${project.nombre}"`)
      console.log(`     Client: ${clientName}`)
      console.log(`     Team: ${teamName}`)
      console.log()
    })
    
    // Count projects with teams
    const projectsWithTeams = await prisma.proyecto.count({
      where: { equipo_id: { not: null } }
    })
    
    console.log('📈 Relationship Statistics:')
    console.log(`   Projects with Teams: ${projectsWithTeams}/${totalProjects} (${Math.round(projectsWithTeams/totalProjects*100)}%)`)
    console.log(`   Projects with Clients: ${totalProjects}/${totalProjects} (100% - required field)`)
    console.log()
    
    // Show teams and their projects
    const teamsWithProjects = await prisma.equipo.findMany({
      include: {
        proyectos: {
          include: { cliente: { select: { nombre: true, razon_social: true } } },
          take: 3
        }
      }
    })
    
    console.log('🏢 Teams and Their Projects:')
    teamsWithProjects.forEach(team => {
      console.log(`  🔹 Team: ${team.nombre}`)
      console.log(`     Projects: ${team.proyectos.length}`)
      team.proyectos.forEach(project => {
        const clientName = project.cliente?.razon_social || project.cliente?.nombre
        console.log(`       - ${project.nombre} (Client: ${clientName})`)
      })
      console.log()
    })
    
    // Check for examples of complete relationships
    const completeProjects = await prisma.proyecto.findMany({
      where: { 
        equipo_id: { not: null }
      },
      include: {
        cliente: { select: { nombre: true, razon_social: true } },
        equipo: { select: { nombre: true } }
      },
      take: 5
    })
    
    console.log('✅ Complete Relationship Examples (Project → Client → Team):')
    completeProjects.forEach(project => {
      const clientName = project.cliente?.razon_social || project.cliente?.nombre
      console.log(`  "${project.nombre}" → "${clientName}" → "${project.equipo?.nombre}"`)
    })
    
  } catch (error) {
    console.error('Error checking relationships:', error)
  }
}

checkRelationships().finally(() => prisma.$disconnect())