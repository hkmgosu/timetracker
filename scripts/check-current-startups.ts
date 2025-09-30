import { prisma } from '../lib/prisma'

async function main() {
  // Check all active Startups teams in your organization
  const adminUser = await prisma.usuario.findUnique({
    where: { email: 'admin@gux.tech' }
  })
  
  const teams = await prisma.equipo.findMany({
    where: {
      nombre: 'Startups',
      activo: true,
      organizacion_id: adminUser?.organizacion_id
    },
    select: {
      id: true,
      nombre: true,
      activo: true,
      created_at: true,
      organizacion_id: true,
      usuarios: {
        where: { activo: true },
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
  
  console.log(`\nFound ${teams.length} active "Startups" team(s) in your organization:\n`)
  teams.forEach((team, index) => {
    console.log(`Team #${index + 1}:`)
    console.log(`  ID: ${team.id}`)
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
