import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function executeProjectCleanup() {
  console.log('🧹 Executing duplicate projects cleanup...')

  // Get all duplicate project names
  const duplicateNames = await prisma.proyecto.groupBy({
    by: ['nombre'],
    _count: { nombre: true },
    having: { nombre: { _count: { gt: 1 } } }
  })

  console.log(`📊 Found ${duplicateNames.length} duplicated project names`)

  if (duplicateNames.length === 0) {
    console.log('✅ No duplicates found!')
    return
  }

  let deletedCount = 0

  for (const dup of duplicateNames) {
    const projects = await prisma.proyecto.findMany({
      where: { nombre: dup.nombre },
      orderBy: { created_at: 'asc' } // Keep the oldest
    })

    console.log(`\n📝 Processing: "${dup.nombre}" (${projects.length} copies)`)

    // Keep first (oldest), delete the rest
    const [keep, ...toDelete] = projects
    console.log(`  ✅ Keeping: ${keep.id} (${keep.created_at})`)

    for (const project of toDelete) {
      console.log(`  ❌ Deleting: ${project.id} (${project.created_at})`)

      try {
        await prisma.proyecto.delete({
          where: { id: project.id }
        })
        deletedCount++
        console.log(`    🗑️  Deleted successfully`)
      } catch (error) {
        console.log(`    ⚠️   Error: ${error}`)
      }
    }
  }

  console.log(`\n🎉 Cleanup complete!`)
  console.log(`  ✅ Deleted ${deletedCount} duplicate projects`)

  // Verify cleanup
  const remaining = await prisma.proyecto.groupBy({
    by: ['nombre'],
    _count: { nombre: true },
    having: { nombre: { _count: { gt: 1 } } }
  })

  const finalCount = await prisma.proyecto.count()

  console.log(`\n📊 Final status:`)
  console.log(`  - Remaining duplicates: ${remaining.length}`)
  console.log(`  - Total projects: ${finalCount}`)

  await prisma.$disconnect()
}

executeProjectCleanup().catch(console.error)
