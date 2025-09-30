import { prisma } from '../lib/prisma'

async function populateTeamsWithExistingUsers() {
  try {
    console.log('👥 Populating teams with existing users...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get available ADMIN users for conversion (excluding main admin)
    const adminUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        rol: 'ADMIN',
        activo: true,
        email: { not: 'admin@gux.tech' } // Keep main admin as ADMIN
      },
      orderBy: { email: 'asc' }
    })
    
    // Get available teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: { where: { activo: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Found ${adminUsers.length} ADMIN users available for conversion`)
    console.log(`📊 Found ${teams.length} teams total\n`)
    
    // Plan assignments: 2-3 users per team
    const assignments = [
      // R-Solver team - assign 2 users
      {
        teamName: 'R-Solver',
        users: adminUsers.slice(0, 2).map((user, index) => ({
          ...user,
          newRole: index === 0 ? 'LEADER' : 'MEMBER'
        }))
      },
      // Startups team - assign 3 users
      {
        teamName: 'Startups', 
        users: adminUsers.slice(2, 5).map((user, index) => ({
          ...user,
          newRole: index === 0 ? 'LEADER' : 'MEMBER'
        }))
      },
      // Supercampeones team - assign 2 users
      {
        teamName: 'Supercampeones',
        users: adminUsers.slice(5, 7).map((user, index) => ({
          ...user,
          newRole: index === 0 ? 'LEADER' : 'MEMBER'
        }))
      }
    ]
    
    console.log('📋 Planned assignments:')
    assignments.forEach(assignment => {
      const team = teams.find(t => t.nombre === assignment.teamName)
      if (team && assignment.users.length > 0) {
        console.log(`\n🏢 ${assignment.teamName}:`)
        assignment.users.forEach(user => {
          console.log(`  - ${user.nombre} ${user.apellido} (${user.email}) → ${user.newRole}`)
        })
      }
    })
    
    console.log('\n❓ Do you want to proceed with these assignments? (y/n)')
    
    // For automation, let's proceed directly
    console.log('✅ Proceeding with assignments...\n')
    
    for (const assignment of assignments) {
      const team = teams.find(t => t.nombre === assignment.teamName)
      if (!team) {
        console.log(`❌ Team ${assignment.teamName} not found`)
        continue
      }
      
      for (const user of assignment.users) {
        try {
          const updated = await prisma.usuario.update({
            where: { id: user.id },
            data: {
              rol: user.newRole,
              equipo_id: team.id
            }
          })
          
          console.log(`✅ ${user.nombre} ${user.apellido} → ${user.newRole} in ${assignment.teamName}`)
          
          // Set as team leader if LEADER role
          if (user.newRole === 'LEADER') {
            await prisma.equipo.update({
              where: { id: team.id },
              data: { lider_id: user.id }
            })
            console.log(`   👑 Set as team leader for ${assignment.teamName}`)
          }
          
        } catch (error) {
          console.error(`❌ Error updating ${user.email}:`, error)
        }
      }
    }
    
    // Show final result
    console.log('\n📊 Final team composition:')
    const updatedTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { activo: true },
          select: { nombre: true, apellido: true, rol: true, email: true }
        },
        lider: {
          select: { nombre: true, apellido: true, rol: true }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    updatedTeams.forEach(team => {
      console.log(`\n🏢 ${team.nombre} (${team.usuarios.length} members):`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido} (${team.lider.rol})`)
      }
      team.usuarios.forEach(user => {
        const icon = user.rol === 'LEADER' ? '👑' : user.rol === 'MEMBER' ? '👤' : '👮'
        console.log(`  ${icon} ${user.nombre} ${user.apellido} (${user.rol})`)
      })
    })
    
    console.log('\n✅ Team population complete!')
    
  } catch (error) {
    console.error('❌ Error populating teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

populateTeamsWithExistingUsers()