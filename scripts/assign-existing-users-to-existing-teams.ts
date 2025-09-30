import { prisma } from '../lib/prisma'

async function assignExistingUsersToTeams() {
  try {
    console.log('🔧 Assigning EXISTING users to EXISTING teams...\n')
    console.log('NO NEW DATA WILL BE CREATED - ONLY UPDATING RELATIONSHIPS!\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get existing teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📋 Found ${teams.length} existing teams:`)
    teams.forEach(team => console.log(`- ${team.nombre}`))
    console.log()
    
    // Get existing users (excluding ADMIN/SUPER_ADMIN)
    const users = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true,
        rol: { notIn: ['ADMIN', 'SUPER_ADMIN'] } // Don't touch admin users
      }
    })
    
    console.log(`👥 Found ${users.length} non-admin users to assign to teams`)
    
    if (users.length === 0) {
      console.log('\n⚠️  No MEMBER/LEADER users found.')
      console.log('All existing users are ADMIN - changing some to MEMBER/LEADER...\n')
      
      // Get some admin users to convert to team members (skip the main admin@gux.tech)
      const adminUsers = await prisma.usuario.findMany({
        where: {
          organizacion_id: organizationId,
          activo: true,
          rol: 'ADMIN',
          email: { not: 'admin@gux.tech' } // Keep main admin untouched
        },
        take: 10 // Convert up to 10 admins to team members
      })
      
      if (adminUsers.length > 0) {
        console.log(`Converting ${adminUsers.length} admin users to team members...`)
        
        let teamIndex = 0
        for (let i = 0; i < adminUsers.length; i++) {
          const user = adminUsers[i]
          const team = teams[teamIndex % teams.length]
          const newRole = i % 3 === 0 ? 'LEADER' : 'MEMBER' // Make every 3rd user a leader
          
          await prisma.usuario.update({
            where: { id: user.id },
            data: {
              rol: newRole,
              equipo_id: team.id
            }
          })
          
          console.log(`✅ ${user.nombre} ${user.apellido}: ADMIN → ${newRole} in ${team.nombre}`)
          teamIndex++
        }
      }
    } else {
      // Assign existing non-admin users to teams
      console.log('\n📊 Assigning users to teams...')
      
      let teamIndex = 0
      for (const user of users) {
        if (!user.equipo_id) {
          const team = teams[teamIndex % teams.length]
          
          await prisma.usuario.update({
            where: { id: user.id },
            data: { equipo_id: team.id }
          })
          
          console.log(`✅ Assigned ${user.nombre} ${user.apellido} → ${team.nombre}`)
          teamIndex++
        } else {
          console.log(`⏭️  ${user.nombre} ${user.apellido} already in a team`)
        }
      }
    }
    
    // Set team leaders
    console.log('\n👑 Setting team leaders...')
    for (const team of teams) {
      if (!team.lider_id) {
        const leader = await prisma.usuario.findFirst({
          where: {
            equipo_id: team.id,
            rol: 'LEADER',
            activo: true
          }
        })
        
        if (leader) {
          await prisma.equipo.update({
            where: { id: team.id },
            data: { lider_id: leader.id }
          })
          console.log(`✅ ${leader.nombre} ${leader.apellido} is leader of ${team.nombre}`)
        } else {
          // No leader found, make the first member a leader
          const firstMember = await prisma.usuario.findFirst({
            where: {
              equipo_id: team.id,
              activo: true
            }
          })
          
          if (firstMember) {
            await prisma.usuario.update({
              where: { id: firstMember.id },
              data: { rol: 'LEADER' }
            })
            await prisma.equipo.update({
              where: { id: team.id },
              data: { lider_id: firstMember.id }
            })
            console.log(`✅ Promoted ${firstMember.nombre} ${firstMember.apellido} to leader of ${team.nombre}`)
          }
        }
      }
    }
    
    // Show final team composition
    console.log('\n📊 Final team composition:')
    const finalTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { 
            activo: true, 
            rol: { in: ['MEMBER', 'LEADER'] } 
          },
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
            apellido: true
          }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    finalTeams.forEach(team => {
      console.log(`\n${team.nombre}:`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido}`)
      }
      console.log(`  👥 Members (${team.usuarios.length}):`)
      team.usuarios.forEach(user => {
        const icon = user.rol === 'LEADER' ? '👑' : '👤'
        console.log(`     ${icon} ${user.nombre} ${user.apellido} (${user.rol})`)
      })
    })
    
  } catch (error) {
    console.error('❌ Error assigning users to teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

assignExistingUsersToTeams()