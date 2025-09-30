import { prisma } from '../lib/prisma'

async function findUsersForTeams() {
  try {
    console.log('🔍 Finding users that should be assigned to teams...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all users regardless of role
    const allUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true
      },
      include: {
        equipo: { select: { nombre: true } }
      },
      orderBy: [{ rol: 'asc' }, { nombre: 'asc' }]
    })
    
    console.log(`📊 Total active users: ${allUsers.length}`)
    
    // Group by role and team assignment
    const roleGroups = {
      ADMIN: allUsers.filter(u => u.rol === 'ADMIN'),
      SUPER_ADMIN: allUsers.filter(u => u.rol === 'SUPER_ADMIN'), 
      LEADER: allUsers.filter(u => u.rol === 'LEADER'),
      MEMBER: allUsers.filter(u => u.rol === 'MEMBER'),
      OTHER: allUsers.filter(u => !['ADMIN', 'SUPER_ADMIN', 'LEADER', 'MEMBER'].includes(u.rol))
    }
    
    console.log('\n📋 Users by role:')
    Object.entries(roleGroups).forEach(([role, users]) => {
      if (users.length > 0) {
        console.log(`\n${role} (${users.length}):`)
        users.forEach(user => {
          const teamInfo = user.equipo?.nombre || 'No team'
          console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
          console.log(`    Team: ${teamInfo}`)
        })
      }
    })
    
    // Find candidates for team assignment
    const candidatesForTeams = allUsers.filter(u => 
      !u.equipo_id && 
      ['LEADER', 'MEMBER'].includes(u.rol)
    )
    
    console.log(`\n🎯 Users that should be assigned to teams (LEADER/MEMBER without teams): ${candidatesForTeams.length}`)
    
    if (candidatesForTeams.length > 0) {
      candidatesForTeams.forEach(user => {
        console.log(`  - ${user.nombre} ${user.apellido} (${user.rol}) - ${user.email}`)
      })
    }
    
    // Show available teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { activo: true },
          select: { nombre: true, apellido: true, rol: true }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`\n🏢 Available teams (${teams.length}):`)
    teams.forEach(team => {
      console.log(`  - ${team.nombre} (${team.usuarios.length} members)`)
      team.usuarios.forEach(user => {
        console.log(`    • ${user.nombre} ${user.apellido} (${user.rol})`)
      })
    })
    
    // Recommendations
    console.log('\n💡 Recommendations:')
    
    if (candidatesForTeams.length > 0) {
      console.log(`  - Assign ${candidatesForTeams.length} LEADER/MEMBER users to teams`)
    }
    
    const emptyTeams = teams.filter(t => t.usuarios.length === 0)
    if (emptyTeams.length > 0) {
      console.log(`  - ${emptyTeams.length} teams have no members: ${emptyTeams.map(t => t.nombre).join(', ')}`)
    }
    
    // Show potential for converting ADMIN users to team members
    const adminUsersForConversion = roleGroups.ADMIN.filter(u => 
      u.email !== 'admin@gux.tech' // Keep main admin
    )
    
    if (adminUsersForConversion.length > 0 && emptyTeams.length > 0) {
      console.log(`  - Consider converting some of ${adminUsersForConversion.length} ADMIN users to LEADER/MEMBER roles`)
      console.log(`    This would populate the ${emptyTeams.length} empty teams with actual members`)
    }
    
  } catch (error) {
    console.error('❌ Error finding users for teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

findUsersForTeams()