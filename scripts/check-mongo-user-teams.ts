import { prisma } from '../lib/prisma'

async function checkMongoUserTeams() {
  try {
    console.log('🔍 Checking if we have more users that should be assigned to teams...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all current users
    const allUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true
      },
      include: {
        equipo: { select: { nombre: true } }
      },
      orderBy: { email: 'asc' }
    })
    
    console.log(`📊 Current user status in PostgreSQL:`)
    console.log(`Total users: ${allUsers.length}\n`)
    
    // Show current assignments
    allUsers.forEach(user => {
      const teamInfo = user.equipo?.nombre || 'No team'
      const roleInfo = user.rol
      console.log(`${user.nombre} ${user.apellido} (${user.email})`)
      console.log(`  Role: ${roleInfo}, Team: ${teamInfo}`)
    })
    
    // Check users without team assignments (excluding admins)
    const usersWithoutTeams = allUsers.filter(u => 
      !u.equipo_id && 
      u.rol !== 'ADMIN' && 
      u.rol !== 'SUPER_ADMIN'
    )
    
    console.log(`\n⚠️  Users without teams (excluding ADMIN/SUPER_ADMIN): ${usersWithoutTeams.length}`)
    
    // Check admins that could be converted to team members
    const adminUsers = allUsers.filter(u => 
      u.rol === 'ADMIN' && 
      u.email !== 'admin@gux.tech' // Keep main admin
    )
    
    console.log(`\n👮 ADMIN users that could be converted to team members: ${adminUsers.length}`)
    adminUsers.forEach(user => {
      console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
    })
    
    // Suggest conversions
    if (adminUsers.length > 0) {
      console.log(`\n💡 Suggestion: Convert some ADMIN users to LEADER/MEMBER roles`)
      console.log(`This would populate teams with actual users instead of just 2 test users`)
      
      const teams = await prisma.equipo.findMany({
        where: { organizacion_id: organizationId },
        orderBy: { nombre: 'asc' }
      })
      
      console.log(`\nAvailable teams for assignment:`)
      teams.forEach(team => {
        console.log(`  - ${team.nombre}`)
      })
      
      console.log(`\n📋 Recommended assignments:`)
      console.log(`Convert 10-12 ADMIN users to LEADER/MEMBER and distribute across 5 teams`)
      console.log(`This would give each team 2-3 members, making the system more realistic`)
    }
    
    // Check projects without proper names
    console.log(`\n📋 Checking project names...`)
    const projectsWithBadNames = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        OR: [
          { nombre: { startsWith: 'Project ' } },
          { nombre: { contains: 'project' } },
          { nombre: { regex: /^\w{24}$/ } } // MongoDB ObjectId pattern
        ]
      },
      take: 10
    })
    
    console.log(`Projects with bad names: ${projectsWithBadNames.length}`)
    if (projectsWithBadNames.length > 0) {
      console.log(`Sample bad project names:`)
      projectsWithBadNames.slice(0, 5).forEach(project => {
        console.log(`  - ${project.nombre}`)
      })
    }
    
  } catch (error) {
    console.error('❌ Error checking user teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkMongoUserTeams()