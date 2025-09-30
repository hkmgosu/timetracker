import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkTimeEntriesConsistency() {
  console.log('🔍 Checking Time Entries Data Consistency...\n')

  try {
    // 1. Count total time entries
    const totalTimeEntries = await prisma.registroHora.count({
      where: { eliminado: false }
    })
    
    console.log(`📊 Total Active Time Entries: ${totalTimeEntries}`)

    // 2. Get sample time entries with full relationships
    const sampleTimeEntries = await prisma.registroHora.findMany({
      where: { eliminado: false },
      take: 10,
      include: {
        usuario: {
          select: { id: true, nombre: true, apellido: true, email: true }
        },
        proyecto: {
          select: { 
            id: true, 
            nombre: true, 
            cliente: { select: { nombre: true } }
          }
        },
        tarea: {
          select: { id: true, nombre: true, estado: true }
        }
      },
      orderBy: { created_at: 'desc' }
    })

    console.log(`\n📋 Sample Time Entries (${sampleTimeEntries.length}):`);
    for (const entry of sampleTimeEntries) {
      const hours = (entry.duracion / 3600).toFixed(2)
      const date = entry.fecha.toISOString().split('T')[0]
      
      console.log(`\n  ⏱️  ${hours}h on ${date}`)
      console.log(`     👤 User: ${entry.usuario.nombre} ${entry.usuario.apellido} (${entry.usuario.email})`)
      console.log(`     🏢 Project: ${entry.proyecto.nombre} → ${entry.proyecto.cliente.nombre}`)
      console.log(`     📋 Task: ${entry.tarea.nombre} (${entry.tarea.estado})`)
      if (entry.descripcion) {
        console.log(`     📝 Description: ${entry.descripcion}`)
      }
    }

    // 3. Check relationship consistency
    console.log(`\n🔗 Relationship Consistency Check:`)
    
    // Check users exist
    const timeEntriesWithUsers = await prisma.registroHora.count({
      where: { 
        eliminado: false,
        usuario: { activo: true }
      }
    })
    console.log(`   👤 Time entries with active users: ${timeEntriesWithUsers}/${totalTimeEntries}`)

    // Check projects exist
    const timeEntriesWithProjects = await prisma.registroHora.count({
      where: { 
        eliminado: false,
        proyecto_id: { not: null }
      }
    })
    console.log(`   🏢 Time entries with valid projects: ${timeEntriesWithProjects}/${totalTimeEntries}`)

    // Check tasks exist
    const timeEntriesWithTasks = await prisma.registroHora.count({
      where: { 
        eliminado: false,
        tarea: { eliminado: false }
      }
    })
    console.log(`   📋 Time entries with valid tasks: ${timeEntriesWithTasks}/${totalTimeEntries}`)

    // 4. Group by user
    const timeEntriesByUser = await prisma.registroHora.groupBy({
      by: ['usuario_id'],
      where: { eliminado: false },
      _count: { id: true },
      _sum: { duracion: true },
      orderBy: { _count: { id: 'desc' } }
    })

    console.log(`\n👥 Time Entries by User (Top 10):`)
    const userIds = timeEntriesByUser.slice(0, 10).map(entry => entry.usuario_id)
    const users = await prisma.usuario.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nombre: true, apellido: true, email: true }
    })

    for (const entry of timeEntriesByUser.slice(0, 10)) {
      const user = users.find(u => u.id === entry.usuario_id)
      const totalHours = entry._sum.duracion ? (entry._sum.duracion / 3600).toFixed(2) : '0'
      
      console.log(`   👤 ${user?.nombre} ${user?.apellido}: ${entry._count.id} entries, ${totalHours}h total`)
    }

    // 5. Group by project
    const timeEntriesByProject = await prisma.registroHora.groupBy({
      by: ['proyecto_id'],
      where: { eliminado: false },
      _count: { id: true },
      _sum: { duracion: true },
      orderBy: { _count: { id: 'desc' } }
    })

    console.log(`\n🏢 Time Entries by Project (Top 10):`)
    const projectIds = timeEntriesByProject.slice(0, 10).map(entry => entry.proyecto_id)
    const projects = await prisma.proyecto.findMany({
      where: { id: { in: projectIds } },
      select: { 
        id: true, 
        nombre: true, 
        cliente: { select: { nombre: true } } 
      }
    })

    for (const entry of timeEntriesByProject.slice(0, 10)) {
      const project = projects.find(p => p.id === entry.proyecto_id)
      const totalHours = entry._sum.duracion ? (entry._sum.duracion / 3600).toFixed(2) : '0'
      
      console.log(`   🏢 ${project?.nombre}: ${entry._count.id} entries, ${totalHours}h total`)
      console.log(`      → Client: ${project?.cliente.nombre}`)
    }

    // 6. Check for recent entries
    const recentEntries = await prisma.registroHora.count({
      where: {
        eliminado: false,
        created_at: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      }
    })
    
    console.log(`\n📅 Recent Time Entries (last 30 days): ${recentEntries}`)

    // 7. Data quality summary
    console.log(`\n✅ Data Quality Summary:`)
    const consistencyPercentage = ((Math.min(timeEntriesWithUsers, timeEntriesWithProjects, timeEntriesWithTasks) / totalTimeEntries) * 100).toFixed(1)
    console.log(`   🎯 Data Consistency: ${consistencyPercentage}%`)
    console.log(`   👥 Unique Users with Time Entries: ${timeEntriesByUser.length}`)
    console.log(`   🏢 Unique Projects with Time Entries: ${timeEntriesByProject.length}`)
    
    if (totalTimeEntries > 0) {
      console.log(`\n🎉 Time Entries Data is Ready for UI Implementation!`)
    } else {
      console.log(`\n⚠️  No time entries found - consider running create-sample-time-entries.ts`)
    }

  } catch (error) {
    console.error('❌ Error checking time entries consistency:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkTimeEntriesConsistency()