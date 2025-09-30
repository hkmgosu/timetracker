import { prisma } from '../lib/prisma'

async function testMigratedData() {
  try {
    console.log('📊 Testing migrated time entries data...\n')
    
    // Get basic statistics
    const stats = await prisma.registroHora.aggregate({
      _sum: { duracion: true },
      _count: { id: true },
      _avg: { duracion: true },
      _min: { fecha: true },
      _max: { fecha: true }
    })
    
    console.log('🎯 Overall Statistics:')
    console.log(`   Total entries: ${stats._count.id?.toLocaleString()}`)
    console.log(`   Total hours: ${Math.round((stats._sum.duracion || 0) / 3600).toLocaleString()}`)
    console.log(`   Average hours per entry: ${((stats._avg.duracion || 0) / 3600).toFixed(2)}`)
    console.log(`   Date range: ${stats._min.fecha?.toISOString().split('T')[0]} to ${stats._max.fecha?.toISOString().split('T')[0]}`)
    
    // Get hours by user
    const userStats = await prisma.registroHora.groupBy({
      by: ['usuario_id'],
      _sum: { duracion: true },
      _count: { id: true },
      orderBy: { _sum: { duracion: 'desc' } },
      take: 10
    })
    
    // Get user names
    const userIds = userStats.map(u => u.usuario_id)
    const users = await prisma.usuario.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nombre: true, apellido: true }
    })
    const userMap = new Map(users.map(u => [u.id, `${u.nombre} ${u.apellido}`]))
    
    console.log('\n👥 Top 10 Users by Hours:')
    userStats.forEach((stat, index) => {
      const userName = userMap.get(stat.usuario_id) || 'Unknown'
      const hours = Math.round((stat._sum.duracion || 0) / 3600)
      console.log(`   ${index + 1}. ${userName}: ${hours}h (${stat._count.id} entries)`)
    })
    
    // Get hours by project
    const projectStats = await prisma.registroHora.groupBy({
      by: ['proyecto_id'],
      _sum: { duracion: true },
      _count: { id: true },
      orderBy: { _sum: { duracion: 'desc' } },
      take: 10
    })
    
    // Get project names
    const projectIds = projectStats.map(p => p.proyecto_id)
    const projects = await prisma.proyecto.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, nombre: true, cliente: { select: { nombre: true, razon_social: true } } }
    })
    const projectMap = new Map(projects.map(p => [
      p.id, 
      `${p.nombre} (${p.cliente?.razon_social || p.cliente?.nombre || 'No client'})`
    ]))
    
    console.log('\n📊 Top 10 Projects by Hours:')
    projectStats.forEach((stat, index) => {
      const projectName = projectMap.get(stat.proyecto_id) || 'Unknown'
      const hours = Math.round((stat._sum.duracion || 0) / 3600)
      console.log(`   ${index + 1}. ${projectName}: ${hours}h (${stat._count.id} entries)`)
    })
    
    // Get monthly distribution
    const monthlyStats = await prisma.registroHora.findMany({
      select: { fecha: true, duracion: true }
    })
    
    const monthlyMap = new Map<string, number>()
    monthlyStats.forEach(entry => {
      const month = entry.fecha.toISOString().slice(0, 7) // YYYY-MM
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + entry.duracion)
    })
    
    console.log('\n📅 Monthly Distribution (Top 12):')
    const sortedMonths = Array.from(monthlyMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
    
    sortedMonths.forEach(([month, seconds], index) => {
      const hours = Math.round(seconds / 3600)
      console.log(`   ${index + 1}. ${month}: ${hours.toLocaleString()}h`)
    })
    
    // Check data relationships
    const entriesWithoutUser = await prisma.registroHora.count({
      where: { usuario_id: null }
    })
    const entriesWithoutProject = await prisma.registroHora.count({
      where: { proyecto_id: null }
    })
    const entriesWithoutTask = await prisma.registroHora.count({
      where: { tarea_id: null }
    })
    
    console.log('\n🔗 Data Integrity:')
    console.log(`   Entries without user: ${entriesWithoutUser}`)
    console.log(`   Entries without project: ${entriesWithoutProject}`)
    console.log(`   Entries without task: ${entriesWithoutTask}`)
    
    console.log('\n✅ Migration verification complete!')
    console.log('\n🎯 Ready for report testing!')
    console.log('   - Navigate to http://localhost:3000/reports')
    console.log('   - Login as admin user')
    console.log('   - Test all 4 report types with real data')
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run test
testMigratedData()