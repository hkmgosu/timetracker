import { prisma } from '../lib/prisma'

async function main() {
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

  console.log('\n=== DUPLICATE TEAMS ANALYSIS ===\n')

  // Show only teams with duplicates
  let totalDuplicates = 0
  const duplicateTeams: string[] = []

  Object.entries(teamsByName).forEach(([nombre, teams]) => {
    if (teams.length > 1) {
      totalDuplicates += teams.length - 1
      duplicateTeams.push(nombre)

      console.log(`📋 Team: "${nombre}" - ${teams.length} instances`)
      teams.forEach((team, index) => {
        console.log(`  ${index + 1}. ID: ${team.id}`)
        console.log(`     Active: ${team.activo}`)
        console.log(`     Created: ${team.created_at.toISOString()}`)
        console.log(`     Members: ${team._count.usuarios}`)
        console.log(`     Projects: ${team._count.proyectos}`)
        console.log(`     Tasks: ${team._count.tareas}`)
        console.log()
      })
    }
  })

  console.log(`\n=== SUMMARY ===`)
  console.log(`Total duplicate team names: ${duplicateTeams.length}`)
  console.log(`Total extra team records: ${totalDuplicates}`)
  console.log(`Duplicate team names: ${duplicateTeams.join(', ')}`)

  await prisma.$disconnect()
}

main()