import { prisma } from '../lib/prisma'

async function balanceRemainingTeams() {
  try {
    console.log('⚖️ Balancing remaining teams (Startups & Supercampeones)...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      orderBy: { nombre: 'asc' }
    })
    
    const startupsTeam = teams.find(t => t.nombre === 'Startups')
    const supercampeonesTeam = teams.find(t => t.nombre === 'Supercampeones')
    
    // Get some projects from teams with the most projects to redistribute
    const designProjects = await prisma.proyecto.findMany({
      where: { 
        organizacion_id: organizationId,
        equipo_id: teams.find(t => t.nombre === 'Diseño')?.id
      },
      take: 15 // Take 15 projects
    })
    
    const gladiadoresProjects = await prisma.proyecto.findMany({
      where: { 
        organizacion_id: organizationId,
        equipo_id: teams.find(t => t.nombre === 'Gladiadores')?.id
      },
      take: 20 // Take 20 projects
    })
    
    console.log(`📊 Moving ${designProjects.length + gladiadoresProjects.length} projects to balance teams`)
    
    // Move some design projects to Startups
    let count = 0
    for (const project of designProjects) {
      await prisma.proyecto.update({
        where: { id: project.id },
        data: { equipo_id: startupsTeam?.id }
      })
      count++
    }
    console.log(`✅ Moved ${designProjects.length} projects to Startups`)
    
    // Move some gladiadores projects to Supercampeones  
    for (const project of gladiadoresProjects) {
      await prisma.proyecto.update({
        where: { id: project.id },
        data: { equipo_id: supercampeonesTeam?.id }
      })
      count++
    }
    console.log(`✅ Moved ${gladiadoresProjects.length} projects to Supercampeones`)
    
    // Show final balanced distribution
    console.log('\n📊 Final balanced distribution:')
    for (const team of teams) {
      const projectCount = await prisma.proyecto.count({
        where: { 
          organizacion_id: organizationId,
          equipo_id: team.id 
        }
      })
      
      const emoji = team.nombre === 'Diseño' ? '🎨' : 
                   team.nombre === 'Gladiadores' ? '📱' :
                   team.nombre === 'R-Solver' ? '⚙️' :
                   team.nombre === 'Startups' ? '🚀' :
                   team.nombre === 'Supercampeones' ? '☁️' : '🏢'
                   
      console.log(`  ${emoji} ${team.nombre}: ${projectCount} projects`)
    }
    
    console.log('\n✅ Team balancing complete!')
    
  } catch (error) {
    console.error('❌ Error balancing teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

balanceRemainingTeams()