import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixDuplicateKeys() {
  console.log('🔧 Fixing duplicate project keys...')

  // Get duplicate project names
  const duplicateNames = await prisma.proyecto.groupBy({
    by: ['nombre'],
    _count: { nombre: true },
    having: { nombre: { _count: { gt: 1 } } }
  })

  console.log(`📊 Found ${duplicateNames.length} duplicate project names`)

  for (const dup of duplicateNames) {
    const projects = await prisma.proyecto.findMany({
      where: { nombre: dup.nombre },
      orderBy: { created_at: 'asc' }
    })

    console.log(`\n📝 Processing: "${dup.nombre}" (${projects.length} copies)`)

    const [keep, ...toDelete] = projects
    console.log(`  ✅ Keeping: ${keep.id}`)

    for (const project of toDelete) {
      console.log(`  🔄 Migrating data from: ${project.id}`)
      
      // Migrate tasks to the project we're keeping
      const taskUpdateResult = await prisma.tarea.updateMany({
        where: { proyecto_id: project.id },
        data: { proyecto_id: keep.id }
      })
      console.log(`    ✅ Migrated ${taskUpdateResult.count} tasks`)

      // Migrate time entries
      const timeUpdateResult = await prisma.registroHora.updateMany({
        where: { proyecto_id: project.id },
        data: { proyecto_id: keep.id }
      })
      console.log(`    ✅ Migrated ${timeUpdateResult.count} time entries`)

      // Now delete the duplicate project
      try {
        await prisma.proyecto.delete({
          where: { id: project.id }
        })
        console.log(`    🗑️  Deleted duplicate project`)
      } catch (error) {
        console.log(`    ⚠️  Error deleting: ${error}`)
      }
    }
  }

  // Verify cleanup
  const remaining = await prisma.proyecto.groupBy({
    by: ['nombre'],
    _count: { nombre: true },
    having: { nombre: { _count: { gt: 1 } } }
  })

  console.log(`\n✅ Cleanup complete!`)
  console.log(`📊 Remaining duplicates: ${remaining.length}`)
  
  const finalCount = await prisma.proyecto.count()
  console.log(`📊 Total projects: ${finalCount}`)

  await prisma.$disconnect()
}

fixDuplicateKeys().catch(console.error)
