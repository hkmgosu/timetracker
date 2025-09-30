import { prisma } from '../lib/prisma'

async function testDashboardStats() {
  try {
    console.log('🔍 Testing dashboard stats queries...')
    
    // Test organizacion_id (using the correct GUX Technologies organization)
    const guxOrgId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    console.log(`📊 Organization ID: ${guxOrgId}`)
    
    // Test clients count
    const activeClients = await prisma.cliente.count({
      where: {
        organizacion_id: guxOrgId,
        activo: true
      }
    })
    console.log(`✅ Active clients: ${activeClients}`)
    
    // Test projects count
    const activeProjects = await prisma.proyecto.count({
      where: {
        organizacion_id: guxOrgId,
        estado: {
          notIn: ['CANCELADO', 'COMPLETADO']
        }
      }
    })
    console.log(`✅ Active projects: ${activeProjects}`)
    
    // Test hours this month
    const totalHoursThisMonth = await prisma.registroHora.aggregate({
      where: {
        organizacion_id: guxOrgId,
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
        }
      },
      _sum: {
        duracion: true
      }
    })
    const totalHours = Math.round((totalHoursThisMonth._sum.duracion || 0) / 3600)
    console.log(`✅ Total hours this month: ${totalHours}h`)
    
    // Test teams query
    const teams = await prisma.equipo.findMany({
      where: {
        organizacion_id: guxOrgId,
        activo: true
      },
      include: {
        _count: {
          select: {
            usuarios: {
              where: { activo: true }
            },
            proyectos: {
              where: { 
                estado: { notIn: ['CANCELADO', 'COMPLETADO'] }
              }
            }
          }
        }
      }
    })
    
    console.log(`✅ Teams found: ${teams.length}`)
    teams.forEach(team => {
      console.log(`  - ${team.nombre}: ${team._count.usuarios} usuarios, ${team._count.proyectos} proyectos`)
    })
    
  } catch (error) {
    console.error('❌ Error testing dashboard stats:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testDashboardStats()