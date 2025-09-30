import { prisma } from '../lib/prisma'

async function main() {
  const adminUser = await prisma.usuario.findUnique({
    where: { email: 'admin@gux.tech' }
  })
  
  const teams = await prisma.equipo.findMany({
    where: {
      nombre: 'Startups',
      organizacion_id: adminUser?.organizacion_id
    },
    select: {
      id: true,
      nombre: true,
      activo: true,
      created_at: true,
      usuarios: {
        select: {
          nombre: true,
          apellido: true,
          email: true
        }
      }
    },
    orderBy: {
      created_at: 'desc'
    }
  })
  
  console.log(`\nFound ${teams.length} Startups team(s):\n`)
  teams.forEach((team, index) => {
    console.log(`Team #${index + 1}:`)
    console.log(`  ID: ${team.id}`)
    console.log(`  Active: ${team.activo}`)
    console.log(`  Created: ${team.created_at.toISOString()}`)
    console.log(`  Members: ${team.usuarios.length}`)
    if (team.usuarios.length > 0) {
      team.usuarios.forEach(u => {
        console.log(`    - ${u.nombre} ${u.apellido} (${u.email})`)
      })
    }
    console.log()
  })
  
  await prisma.$disconnect()
}

main()
