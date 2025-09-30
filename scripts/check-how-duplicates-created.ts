import { prisma } from '../lib/prisma'

async function main() {
  // Check all Startups teams (active and inactive)
  const teams = await prisma.equipo.findMany({
    where: {
      nombre: 'Startups'
    },
    select: {
      id: true,
      nombre: true,
      activo: true,
      organizacion_id: true,
      created_at: true,
      usuarios: {
        select: {
          email: true
        }
      }
    },
    orderBy: {
      created_at: 'asc'
    }
  })
  
  console.log(`\nFound ${teams.length} "Startups" teams (active + inactive):\n`)
  teams.forEach((team, index) => {
    console.log(`Team #${index + 1}:`)
    console.log(`  Created: ${team.created_at.toISOString()}`)
    console.log(`  Active: ${team.activo}`)
    console.log(`  Organization ID: ${team.organizacion_id}`)
    console.log(`  Members: ${team.usuarios.length}`)
    console.log()
  })
  
  // Check if they're in the same organization
  const uniqueOrgs = [...new Set(teams.map(t => t.organizacion_id))]
  console.log(`Teams span ${uniqueOrgs.length} organization(s)`)
  
  await prisma.$disconnect()
}

main()
