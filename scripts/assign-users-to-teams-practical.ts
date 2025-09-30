import { prisma } from '../lib/prisma'

async function assignUsersToTeamsPractical() {
  try {
    console.log('👥 Assigning users to teams for immediate population...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get current ADMIN users (excluding main admin)
    const availableUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        rol: 'ADMIN',
        activo: true,
        email: { 
          notIn: ['admin@gux.tech'] // Keep main admin as ADMIN
        }
      },
      orderBy: { email: 'asc' }
    })
    
    // Get teams that need members
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: { where: { activo: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Available users for assignment: ${availableUsers.length}`)
    console.log(`📊 Teams available: ${teams.length}`)
    
    // Define specific assignments - assign 2-3 users per empty team
    const assignments = [
      {
        teamName: 'R-Solver',
        users: [
          { email: 'dherrera@gux.tech', role: 'LEADER' },
          { email: 'equiroz@gux.tech', role: 'MEMBER' }
        ]
      },
      {
        teamName: 'Startups',
        users: [
          { email: 'rodrigo@gux.tech', role: 'LEADER' },
          { email: 'matias@gux.tech', role: 'MEMBER' },
          { email: 'catalinapayera@gmail.com', role: 'MEMBER' }
        ]
      },
      {
        teamName: 'Supercampeones',
        users: [
          { email: 'msanz@gux.tech', role: 'LEADER' },
          { email: 'katterine.castillo@gmail.com', role: 'MEMBER' }
        ]
      }
    ]
    
    console.log('📋 Planned assignments:')
    
    for (const assignment of assignments) {
      const team = teams.find(t => t.nombre === assignment.teamName)
      if (!team) {
        console.log(`❌ Team ${assignment.teamName} not found`)
        continue
      }
      
      console.log(`\n🏢 ${assignment.teamName}:`)
      
      for (const userAssignment of assignment.users) {
        const user = availableUsers.find(u => u.email === userAssignment.email)
        if (!user) {
          console.log(`  ❌ User ${userAssignment.email} not found`)
          continue
        }
        
        console.log(`  - ${user.nombre} ${user.apellido} (${user.email}) → ${userAssignment.role}`)
        
        // Update user role and team
        try {
          await prisma.usuario.update({
            where: { id: user.id },
            data: {
              rol: userAssignment.role,
              equipo_id: team.id
            }
          })
          
          console.log(`    ✅ Updated successfully`)
          
          // Set as team leader if LEADER role
          if (userAssignment.role === 'LEADER') {
            await prisma.equipo.update({
              where: { id: team.id },
              data: { lider_id: user.id }
            })
            console.log(`    👑 Set as team leader`)
          }
          
        } catch (error) {
          console.error(`    ❌ Error updating:`, error)
        }
      }
    }
    
    // Show final result
    console.log('\n📊 Updated team composition:')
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
      if (team.usuarios.length === 0) {
        console.log(`  📝 No members assigned`)
      } else {
        team.usuarios.forEach(user => {
          const icon = user.rol === 'LEADER' ? '👑' : user.rol === 'MEMBER' ? '👤' : '👮'
          console.log(`  ${icon} ${user.nombre} ${user.apellido} (${user.rol})`)
        })
      }
    })
    
    // Final summary
    const totalUsersInTeams = updatedTeams.reduce((sum, team) => sum + team.usuarios.length, 0)
    console.log(`\n✅ Assignment complete!`)
    console.log(`📊 Total users now in teams: ${totalUsersInTeams}`)
    console.log(`📊 Teams with members: ${updatedTeams.filter(t => t.usuarios.length > 0).length}/${updatedTeams.length}`)
    
  } catch (error) {
    console.error('❌ Error assigning users to teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

assignUsersToTeamsPractical()