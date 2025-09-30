import { prisma } from '../lib/prisma'

async function checkAdminUserOrg() {
  try {
    console.log('🔍 Checking admin user organization...')
    
    // Find admin users and their organizations
    const adminUsers = await prisma.usuario.findMany({
      where: {
        rol: {
          in: ['ADMIN', 'SUPER_ADMIN']
        },
        activo: true
      },
      include: {
        organizacion: {
          select: {
            id: true,
            nombre: true
          }
        }
      }
    })
    
    console.log('👥 Admin users found:')
    adminUsers.forEach(user => {
      console.log(`  - ${user.nombre} ${user.apellido} (${user.email})`)
      console.log(`    Role: ${user.rol}`)
      console.log(`    Organization: ${user.organizacion.nombre} (${user.organizacion.id})`)
      console.log('')
    })

    // Check the specific user ID we saw in server logs
    const specificUser = await prisma.usuario.findFirst({
      where: {
        id: 'bcdcd017-790d-4e46-8e1e-be3ba5ff62e6'
      },
      include: {
        organizacion: {
          select: {
            id: true,
            nombre: true
          }
        }
      }
    })

    if (specificUser) {
      console.log(`🎯 Specific user from server logs:`)
      console.log(`  - ${specificUser.nombre} ${specificUser.apellido} (${specificUser.email})`)
      console.log(`    Role: ${specificUser.rol}`)
      console.log(`    Organization: ${specificUser.organizacion.nombre} (${specificUser.organizacion.id})`)
    } else {
      console.log(`❌ User bcdcd017-790d-4e46-8e1e-be3ba5ff62e6 not found`)
    }
    
  } catch (error) {
    console.error('❌ Error checking admin user organization:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkAdminUserOrg()