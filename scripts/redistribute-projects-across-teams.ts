import { prisma } from '../lib/prisma'

async function redistributeProjectsAcrossTeams() {
  try {
    console.log('🔄 Redistributing projects across all teams...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Found ${teams.length} teams:`)
    teams.forEach(team => console.log(`  - ${team.nombre} (${team.id})`))
    
    // Get all projects currently assigned to Startups
    const projects = await prisma.proyecto.findMany({
      where: { 
        organizacion_id: organizationId,
        equipo_id: teams.find(t => t.nombre === 'Startups')?.id
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`\n📊 Found ${projects.length} projects to redistribute\n`)
    
    // Create distribution strategy based on project types/names
    const distributionRules = [
      {
        team: 'Diseño',
        keywords: ['Portal', 'Web', 'UI', 'UX', 'Dashboard', 'Frontend'],
        color: '🎨'
      },
      {
        team: 'R-Solver',
        keywords: ['API', 'Sistema', 'Integración', 'Backend', 'Microservicios'],
        color: '⚙️'
      },
      {
        team: 'Gladiadores',
        keywords: ['Mobile', 'App', 'iOS', 'Android', 'Móvil'],
        color: '📱'
      },
      {
        team: 'Supercampeones',
        keywords: ['Cloud', 'AWS', 'Migración', 'DevOps', 'Infraestructura'],
        color: '☁️'
      },
      {
        team: 'Startups',
        keywords: [], // Default/fallback team
        color: '🚀'
      }
    ]
    
    const updates = []
    
    // Assign projects based on keywords in their names
    for (const project of projects) {
      let assignedTeam = null
      
      // Check each rule for keyword matches
      for (const rule of distributionRules) {
        if (rule.keywords.length > 0) {
          const hasKeyword = rule.keywords.some(keyword => 
            project.nombre.toLowerCase().includes(keyword.toLowerCase())
          )
          
          if (hasKeyword) {
            assignedTeam = teams.find(t => t.nombre === rule.team)
            break
          }
        }
      }
      
      // If no specific match, keep in Startups (fallback)
      if (!assignedTeam) {
        assignedTeam = teams.find(t => t.nombre === 'Startups')
      }
      
      updates.push({
        project,
        newTeam: assignedTeam,
        rule: distributionRules.find(r => r.team === assignedTeam?.nombre)
      })
    }
    
    // Show distribution preview
    console.log('📋 Planned distribution:')
    const teamCounts = {}
    teams.forEach(team => teamCounts[team.nombre] = 0)
    
    updates.forEach(update => {
      teamCounts[update.newTeam.nombre]++
    })
    
    Object.entries(teamCounts).forEach(([teamName, count]) => {
      const rule = distributionRules.find(r => r.team === teamName)
      console.log(`  ${rule?.color} ${teamName}: ${count} projects`)
    })
    
    console.log('\n📋 Sample assignments:')
    const samplesByTeam = {}
    updates.forEach(update => {
      const teamName = update.newTeam.nombre
      if (!samplesByTeam[teamName]) samplesByTeam[teamName] = []
      if (samplesByTeam[teamName].length < 3) {
        samplesByTeam[teamName].push(update.project.nombre)
      }
    })
    
    Object.entries(samplesByTeam).forEach(([teamName, samples]) => {
      const rule = distributionRules.find(r => r.team === teamName)
      console.log(`\n  ${rule?.color} ${teamName}:`)
      samples.forEach(name => console.log(`    - "${name}"`))
    })
    
    console.log('\n❓ Proceed with redistribution? (y/n)')
    console.log('✅ Proceeding with redistribution...\n')
    
    // Execute updates
    let updateCount = 0
    for (const update of updates) {
      try {
        await prisma.proyecto.update({
          where: { id: update.project.id },
          data: { equipo_id: update.newTeam.id }
        })
        
        updateCount++
        if (updateCount % 20 === 0) {
          console.log(`✅ Updated ${updateCount}/${updates.length} projects...`)
        }
      } catch (error) {
        console.error(`❌ Error updating project ${update.project.nombre}:`, error)
      }
    }
    
    console.log(`\n✅ Successfully redistributed ${updateCount} projects`)
    
    // Show final distribution
    console.log('\n📊 Final distribution:')
    for (const team of teams) {
      const projectCount = await prisma.proyecto.count({
        where: { 
          organizacion_id: organizationId,
          equipo_id: team.id 
        }
      })
      
      const rule = distributionRules.find(r => r.team === team.nombre)
      console.log(`  ${rule?.color} ${team.nombre}: ${projectCount} projects`)
    }
    
  } catch (error) {
    console.error('❌ Error redistributing projects:', error)
  } finally {
    await prisma.$disconnect()
  }
}

redistributeProjectsAcrossTeams()