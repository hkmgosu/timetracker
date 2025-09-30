import { prisma } from '../lib/prisma'

async function fixTeamNames() {
  try {
    console.log('🔧 Fixing team names to proper display values...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get current teams with bad names
    const teams = await prisma.equipo.findMany({
      where: { 
        organizacion_id: organizationId,
        nombre: { startsWith: 'Team ' }
      },
      orderBy: { created_at: 'asc' }
    })
    
    console.log(`📋 Found ${teams.length} teams to fix:`)
    teams.forEach((team, index) => {
      console.log(`${index + 1}. ${team.nombre} (ID: ${team.id})`)
    })
    console.log()
    
    // Proper team names to assign (in order)
    const properNames = [
      { name: 'Startups', description: 'Equipo de desarrollo Startups' },
      { name: 'Gladiadores', description: 'Equipo de desarrollo Gladiadores' },
      { name: 'Supercampeones', description: 'Equipo de desarrollo Supercampeones' },
      { name: 'R-Solver', description: 'Equipo de desarrollo R-Solver' },
      { name: 'Diseño', description: 'Equipo de diseño y UX/UI' }
    ]
    
    // Update each team with proper names
    for (let i = 0; i < teams.length && i < properNames.length; i++) {
      const team = teams[i]
      const properName = properNames[i]
      
      const updated = await prisma.equipo.update({
        where: { id: team.id },
        data: {
          nombre: properName.name,
          descripcion: properName.description
        }
      })
      console.log(`✅ Updated: "${team.nombre}" → "${updated.nombre}"`)
    }
    
    // Verify the changes
    console.log('\n📊 Final team names:')
    const updatedTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      select: { nombre: true, descripcion: true },
      orderBy: { nombre: 'asc' }
    })
    
    updatedTeams.forEach((team, index) => {
      console.log(`${index + 1}. ${team.nombre}`)
      if (team.descripcion) {
        console.log(`   ${team.descripcion}`)
      }
    })
    
  } catch (error) {
    console.error('❌ Error fixing team names:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixTeamNames()