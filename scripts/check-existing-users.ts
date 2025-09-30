import { prisma } from '../lib/prisma'

async function checkExistingUsers() {
  try {
    console.log('🔍 Checking existing users and their team assignments...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all users
    const allUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true
      },
      include: {
        equipo: true
      },
      orderBy: { rol: 'asc' }
    })
    
    console.log(`📊 Total active users: ${allUsers.length}\n`)
    
    // Group by role
    const byRole = {
      ADMIN: allUsers.filter(u => u.rol === 'ADMIN'),
      SUPER_ADMIN: allUsers.filter(u => u.rol === 'SUPER_ADMIN'),
      LEADER: allUsers.filter(u => u.rol === 'LEADER'),
      MEMBER: allUsers.filter(u => u.rol === 'MEMBER')
    }
    
    console.log('👥 Users by role:')
    console.log(`- ADMIN: ${byRole.ADMIN.length}`)
    console.log(`- SUPER_ADMIN: ${byRole.SUPER_ADMIN.length}`)
    console.log(`- LEADER: ${byRole.LEADER.length}`)
    console.log(`- MEMBER: ${byRole.MEMBER.length}`)
    console.log()
    
    // Show ADMIN users (we don't want to change these)
    if (byRole.ADMIN.length > 0) {
      console.log('🔒 ADMIN users (DO NOT MODIFY):')
      byRole.ADMIN.forEach(user => {
        console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
        console.log(`    Team: ${user.equipo?.nombre || 'No team'}`)
      })
      console.log()
    }
    
    // Show LEADER users
    if (byRole.LEADER.length > 0) {
      console.log('👑 LEADER users:')
      byRole.LEADER.forEach(user => {
        console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
        console.log(`    Team: ${user.equipo?.nombre || 'No team assigned'}`)
      })
      console.log()
    }
    
    // Show MEMBER users
    if (byRole.MEMBER.length > 0) {
      console.log('👤 MEMBER users:')
      byRole.MEMBER.forEach(user => {
        console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
        console.log(`    Team: ${user.equipo?.nombre || 'No team assigned'}`)
      })
      console.log()
    }
    
    // Count users without teams (excluding ADMIN/SUPER_ADMIN)
    const usersWithoutTeams = allUsers.filter(u => 
      !u.equipo_id && 
      u.rol !== 'ADMIN' && 
      u.rol !== 'SUPER_ADMIN'
    )
    
    if (usersWithoutTeams.length > 0) {
      console.log(`⚠️  ${usersWithoutTeams.length} MEMBER/LEADER users without teams:`)
      usersWithoutTeams.forEach(user => {
        console.log(`  - ${user.nombre} ${user.apellido} (${user.rol})`)
      })
    } else {
      console.log('✅ All MEMBER/LEADER users have teams assigned')
    }
    
    // Show team member counts
    console.log('\n📊 Current team member counts:')
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: {
          select: {
            usuarios: { where: { activo: true, rol: { in: ['MEMBER', 'LEADER'] } } }
          }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    teams.forEach(team => {
      console.log(`- ${team.nombre}: ${team._count.usuarios} members`)
    })
    
  } catch (error) {
    console.error('❌ Error checking users:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkExistingUsers()