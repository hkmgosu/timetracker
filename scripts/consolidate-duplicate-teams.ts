import { prisma } from '../lib/prisma'

async function main() {
  console.log('\n=== CONSOLIDATING DUPLICATE TEAMS ===\n')

  // Find all teams grouped by name
  const allTeams = await prisma.equipo.findMany({
    select: {
      id: true,
      nombre: true,
      activo: true,
      created_at: true,
      _count: {
        select: {
          usuarios: true,
          proyectos: true,
          tareas: true
        }
      }
    },
    orderBy: [
      { nombre: 'asc' },
      { created_at: 'asc' }
    ]
  })

  // Group by team name
  const teamsByName = allTeams.reduce((acc, team) => {
    if (!acc[team.nombre]) {
      acc[team.nombre] = []
    }
    acc[team.nombre].push(team)
    return acc
  }, {} as Record<string, typeof allTeams>)

  let totalConsolidated = 0
  let totalDeleted = 0

  // Process each team name with duplicates
  for (const [nombre, teams] of Object.entries(teamsByName)) {
    if (teams.length <= 1) continue // Skip teams without duplicates

    console.log(`\n📋 Processing team: "${nombre}" (${teams.length} instances)`)

    // Find the "best" team to keep (most recently created - last created)
    const sortedTeams = teams.sort((a, b) => {
      return b.created_at.getTime() - a.created_at.getTime() // Descending by date (newest first)
    })

    const keepTeam = sortedTeams[0]
    const duplicateTeams = sortedTeams.slice(1)

    console.log(`   ✅ Keeping team (most recent): ${keepTeam.id}`)
    console.log(`      Created: ${keepTeam.created_at.toISOString()}`)
    console.log(`      Members: ${keepTeam._count.usuarios}, Projects: ${keepTeam._count.proyectos}, Tasks: ${keepTeam._count.tareas}`)

    // Consolidate each duplicate
    for (const duplicate of duplicateTeams) {
      console.log(`\n   🔄 Consolidating duplicate: ${duplicate.id}`)
      console.log(`      Members: ${duplicate._count.usuarios}, Projects: ${duplicate._count.proyectos}, Tasks: ${duplicate._count.tareas}`)

      try {
        // Move members
        if (duplicate._count.usuarios > 0) {
          const membersUpdated = await prisma.usuario.updateMany({
            where: { equipo_id: duplicate.id },
            data: { equipo_id: keepTeam.id }
          })
          console.log(`      ✓ Moved ${membersUpdated.count} members`)
        }

        // Move projects
        if (duplicate._count.proyectos > 0) {
          const projectsUpdated = await prisma.proyecto.updateMany({
            where: { equipo_id: duplicate.id },
            data: { equipo_id: keepTeam.id }
          })
          console.log(`      ✓ Moved ${projectsUpdated.count} projects`)
        }

        // Move tasks
        if (duplicate._count.tareas > 0) {
          const tasksUpdated = await prisma.tarea.updateMany({
            where: { equipo_id: duplicate.id },
            data: { equipo_id: keepTeam.id }
          })
          console.log(`      ✓ Moved ${tasksUpdated.count} tasks`)
        }

        // Soft delete the empty duplicate
        await prisma.equipo.update({
          where: { id: duplicate.id },
          data: { activo: false }
        })
        console.log(`      ✓ Soft-deleted duplicate team`)

        totalDeleted++
      } catch (error) {
        console.error(`      ❌ Error consolidating duplicate:`, error)
      }
    }

    totalConsolidated++
  }

  console.log(`\n\n=== CONSOLIDATION SUMMARY ===`)
  console.log(`Team names consolidated: ${totalConsolidated}`)
  console.log(`Duplicate teams deleted: ${totalDeleted}`)
  console.log(`\n✅ Database cleanup complete!`)

  await prisma.$disconnect()
}

main()