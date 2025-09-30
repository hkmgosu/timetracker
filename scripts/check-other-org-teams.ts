import { prisma } from '../lib/prisma'

async function checkOtherOrgTeams() {
  try {
    console.log('🔍 Checking teams in the other organization...')
    
    // Check the GUX organization (not GUX Technologies) - this had 21 teams
    const guxOrgId = '20da34d4-8698-43ff-802a-55b0264d2943' // GUX
    
    const teams = await prisma.equipo.findMany({
      where: {
        organizacion_id: guxOrgId,
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        activo: true,
        _count: {
          select: {
            usuarios: {
              where: { activo: true }
            },
            proyectos: {
              where: { estado: { not: 'cancelled' } }
            }
          }
        },
        usuarios: {
          where: { activo: true },
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
          take: 5
        }
      },
      take: 10
    })
    
    console.log(`📊 Found ${teams.length} teams in GUX organization`)
    
    teams.forEach((team, index) => {
      console.log(`\n${index + 1}. Team: ${team.nombre}`)
      console.log(`   ID: ${team.id}`)
      console.log(`   Description: ${team.descripcion || 'None'}`)
      console.log(`   Members: ${team._count.usuarios}`)
      console.log(`   Projects: ${team._count.proyectos}`)
      if (team.usuarios.length > 0) {
        console.log(`   Sample users:`)
        team.usuarios.forEach(user => {
          console.log(`     - ${user.nombre} ${user.apellido} (${user.rol})`)
        })
      }
    })
    
  } catch (error) {
    console.error('❌ Error checking other org teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkOtherOrgTeams()