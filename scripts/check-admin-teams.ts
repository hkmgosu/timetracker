import { prisma } from '../lib/prisma'

async function checkAdminTeams() {
  try {
    console.log('🔍 Checking admin@gux.tech teams visibility...\n')
    
    // Find admin user
    const admin = await prisma.usuario.findFirst({
      where: { email: 'admin@gux.tech' },
      include: {
        organizacion: true,
        equipo: true
      }
    })
    
    if (!admin) {
      console.log('❌ Admin user not found')
      return
    }
    
    console.log('👤 Admin User:')
    console.log(`- Email: ${admin.email}`)
    console.log(`- Role: ${admin.role}`)
    console.log(`- Organization: ${admin.organizacion?.nombre} (ID: ${admin.organizacion_id})`)
    console.log(`- Team: ${admin.equipo?.nombre || 'No team assigned'}`)
    console.log()
    
    // Get teams for admin's organization
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: admin.organizacion_id },
      include: {
        _count: {
          select: {
            usuarios: { where: { activo: true } },
            proyectos: true
          }
        }
      }
    })
    
    console.log(`📋 Teams in ${admin.organizacion?.nombre}:`)
    if (teams.length === 0) {
      console.log('❌ No teams found')
    } else {
      teams.forEach((team, index) => {
        console.log(`${index + 1}. ${team.nombre}`)
        console.log(`   - ID: ${team.id}`)
        console.log(`   - Members: ${team._count.usuarios}`)
        console.log(`   - Projects: ${team._count.proyectos}`)
        console.log(`   - Active: ${team.activo}`)
      })
    }
    
    // Check what the API would return
    console.log('\n🔍 What /api/teams would return:')
    const apiResponse = teams.map(team => ({
      id: team.id,
      name: team.nombre,
      description: team.descripcion,
      active: team.activo,
      memberCount: team._count.usuarios,
      projectCount: team._count.proyectos,
      taskCount: 0, // We know this is 0
      status: team.activo ? 'Activo' : 'Inactivo',
      members: [] // Empty for now
    }))
    
    console.log('API Response structure:')
    console.log(`- Teams count: ${apiResponse.length}`)
    console.log(`- First team: ${JSON.stringify(apiResponse[0], null, 2)}`)
    
    // Summary
    console.log('\n📊 Summary:')
    if (admin.role === 'ADMIN' || admin.role === 'SUPER_ADMIN') {
      console.log('✅ Admin should see "Células" tab')
      console.log(`✅ Should display ${teams.length} teams`)
      if (teams.every(t => t._count.usuarios === 0)) {
        console.log('⚠️  All teams have 0 members - "Miembros" tab will be empty')
      }
    } else {
      console.log('❌ User is not ADMIN/SUPER_ADMIN - cannot see teams')
    }
    
  } catch (error) {
    console.error('❌ Error checking admin teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkAdminTeams()