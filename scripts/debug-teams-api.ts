import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'

async function debugTeamsApi() {
  try {
    console.log('🔍 Debugging teams API data...')
    
    // Simulate the same query as the API
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1' // GUX Technologies
    
    const where = {
      organizacion_id: organizationId,
    }
    
    // Query teams exactly like the API does
    const teams = await prisma.equipo.findMany({
      where,
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        activo: true,
        created_at: true,
        updated_at: true,
        lider: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
          }
        },
        manager: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
          }
        },
        _count: {
          select: {
            usuarios: {
              where: {
                activo: true
              }
            },
            proyectos: {
              where: {
                estado: { not: 'cancelled' }
              }
            },
            tareas: {
              where: {
                eliminado: false
              }
            }
          }
        },
        usuarios: {
          where: {
            activo: true
          },
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
            valor_hora: true,
            posicion: true,
          },
          take: 10, // Primeros 10 miembros
          orderBy: {
            nombre: 'asc'
          }
        }
      },
      orderBy: [
        { activo: 'desc' }, // Active teams first
        { updated_at: 'desc' }
      ],
      take: 50,
      skip: 0,
    })
    
    console.log(`📊 Found ${teams.length} teams`)
    
    teams.forEach((team, index) => {
      console.log(`\n${index + 1}. Team: ${team.nombre}`)
      console.log(`   ID: ${team.id}`)
      console.log(`   Description: ${team.descripcion || 'None'}`)
      console.log(`   Active: ${team.activo}`)
      console.log(`   Leader: ${team.lider ? `${team.lider.nombre} ${team.lider.apellido}` : 'None'}`)
      console.log(`   Manager: ${team.manager ? `${team.manager.nombre} ${team.manager.apellido}` : 'None'}`)
      console.log(`   Members: ${team._count.usuarios}`)
      console.log(`   Projects: ${team._count.proyectos}`)
      console.log(`   Tasks: ${team._count.tareas}`)
      console.log(`   User list:`)
      team.usuarios.forEach(user => {
        console.log(`     - ${user.nombre} ${user.apellido} (${user.email}) - ${user.rol}`)
      })
    })
    
    // Now transform like the API does
    const transformedTeams = teams.map(team => ({
      id: team.id,
      name: team.nombre,
      description: team.descripcion,
      active: team.activo,
      leader: team.lider ? {
        id: team.lider.id,
        name: `${team.lider.nombre} ${team.lider.apellido}`,
        email: team.lider.email,
        hourly_rate: team.lider.valor_hora ? Number(team.lider.valor_hora) : 0,
      } : null,
      manager: team.manager ? {
        id: team.manager.id,
        name: `${team.manager.nombre} ${team.manager.apellido}`,
        email: team.manager.email,
        hourly_rate: team.manager.valor_hora ? Number(team.manager.valor_hora) : 0,
      } : null,
      members: team.usuarios.map(usuario => ({
        id: usuario.id,
        name: `${usuario.nombre} ${usuario.apellido}`,
        email: usuario.email,
        role: usuario.rol,
        position: usuario.posicion,
        hourly_rate: usuario.valor_hora ? Number(usuario.valor_hora) : 0,
      })),
      stats: {
        members_count: team._count.usuarios,
        projects_count: team._count.proyectos,
        tasks_count: team._count.tareas,
      },
      created_at: team.created_at,
      updated_at: team.updated_at,
    }))
    
    console.log('\n🔄 API Response Structure:')
    console.log(JSON.stringify({ teams: transformedTeams }, null, 2))
    
  } catch (error) {
    console.error('❌ Error debugging teams API:', error)
  } finally {
    await prisma.$disconnect()
  }
}

debugTeamsApi()