import { prisma } from '../lib/prisma'

async function validateUserRoles() {
  try {
    console.log('🔍 Validating user roles and team assignments...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all users grouped by role
    const allUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true
      },
      include: {
        equipo: {
          select: { nombre: true }
        }
      },
      orderBy: [{ rol: 'asc' }, { nombre: 'asc' }]
    })
    
    console.log(`📊 Total active users: ${allUsers.length}\n`)
    
    // Group by role
    const roleGroups = {
      ADMIN: allUsers.filter(u => u.rol === 'ADMIN'),
      SUPER_ADMIN: allUsers.filter(u => u.rol === 'SUPER_ADMIN'), 
      LEADER: allUsers.filter(u => u.rol === 'LEADER'),
      MEMBER: allUsers.filter(u => u.rol === 'MEMBER')
    }
    
    // Show detailed breakdown
    Object.entries(roleGroups).forEach(([role, users]) => {
      console.log(`👥 ${role} users (${users.length}):`)
      if (users.length === 0) {
        console.log('   - None\n')
        return
      }
      
      users.forEach(user => {
        const teamInfo = user.equipo?.nombre || 'No team'
        console.log(`   - ${user.nombre} ${user.apellido} (${user.email})`)
        console.log(`     Team: ${teamInfo}`)
      })
      console.log()
    })
    
    // Validate team assignments
    console.log('📋 Team composition validation:')
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { activo: true },
          select: {
            nombre: true,
            apellido: true,
            email: true,
            rol: true
          }
        },
        lider: {
          select: {
            nombre: true,
            apellido: true,
            rol: true
          }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    teams.forEach(team => {
      console.log(`\n🏢 ${team.nombre}:`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido} (${team.lider.rol})`)
      } else {
        console.log(`  ⚠️  No leader assigned`)
      }
      
      if (team.usuarios.length === 0) {
        console.log(`  👥 Members: None`)
      } else {
        console.log(`  👥 Members (${team.usuarios.length}):`)
        team.usuarios.forEach(user => {
          const icon = user.rol === 'LEADER' ? '👑' : user.rol === 'MEMBER' ? '👤' : '👮'
          console.log(`     ${icon} ${user.nombre} ${user.apellido} (${user.rol})`)
        })
      }
    })
    
    // Check for inconsistencies
    console.log('\n🔍 Validation checks:')
    const issues = []
    
    // Check if leaders are assigned to teams but not set as team leaders
    const leadersWithoutTeamLeadership = roleGroups.LEADER.filter(leader => {
      const teamWhereLeader = teams.find(team => team.lider?.rol === 'LEADER' && team.usuarios.some(u => u.email === leader.email))
      return leader.equipo && !teamWhereLeader
    })
    
    if (leadersWithoutTeamLeadership.length > 0) {
      issues.push(`${leadersWithoutTeamLeadership.length} LEADER users assigned to teams but not set as team leaders`)
    }
    
    // Check if team leaders have LEADER role
    const teamLeadersWithWrongRole = teams.filter(team => 
      team.lider && team.lider.rol !== 'LEADER'
    )
    
    if (teamLeadersWithWrongRole.length > 0) {
      issues.push(`${teamLeadersWithWrongRole.length} teams have leaders without LEADER role`)
    }
    
    // Check for users without teams (excluding ADMIN/SUPER_ADMIN)
    const usersWithoutTeams = [...roleGroups.LEADER, ...roleGroups.MEMBER].filter(u => !u.equipo)
    
    if (usersWithoutTeams.length > 0) {
      issues.push(`${usersWithoutTeams.length} LEADER/MEMBER users without team assignment`)
    }
    
    if (issues.length === 0) {
      console.log('✅ All role assignments look consistent!')
    } else {
      console.log('⚠️  Issues found:')
      issues.forEach(issue => console.log(`   - ${issue}`))
    }
    
    // Summary
    console.log('\n📊 Summary:')
    console.log(`- Total users: ${allUsers.length}`)
    console.log(`- ADMIN: ${roleGroups.ADMIN.length} (can see all, no time tracking)`)
    console.log(`- SUPER_ADMIN: ${roleGroups.SUPER_ADMIN.length} (can see all, no time tracking)`) 
    console.log(`- LEADER: ${roleGroups.LEADER.length} (can register hours, edit assigned projects/clients)`)
    console.log(`- MEMBER: ${roleGroups.MEMBER.length} (can register hours, read-only access)`)
    console.log(`- Teams with members: ${teams.filter(t => t.usuarios.length > 0).length}/${teams.length}`)
    
  } catch (error) {
    console.error('❌ Error validating user roles:', error)
  } finally {
    await prisma.$disconnect()
  }
}

validateUserRoles()