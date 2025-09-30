import { prisma } from '../lib/prisma'

async function main() {
  const teams = await prisma.equipo.findMany({
    where: {
      nombre: 'Startups'
    },
    include: {
      usuarios: {
        select: {
          nombre: true,
          apellido: true,
          email: true
        }
      }
    }
  })
  
  console.log(`\n=== FOUND ${teams.length} TEAMS NAMED "STARTUPS" ===\n`)
  teams.forEach((team, index) => {
    console.log(`Team #${index + 1}:`)
    console.log(`  ID: ${team.id}`)
    console.log(`  Active: ${team.activo}`)
    console.log(`  Members: ${team.usuarios.length}`)
    team.usuarios.forEach(m => {
      console.log(`    - ${m.nombre} ${m.apellido} (${m.email})`)
    })
    console.log()
  })
  
  await prisma.$disconnect()
}

main()
