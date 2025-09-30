import { prisma } from '../lib/prisma'

async function main() {
  // Check equiroz's actual team assignment
  const equiroz = await prisma.usuario.findUnique({
    where: { email: 'equiroz@gux.tech' },
    select: {
      id: true,
      nombre: true,
      apellido: true,
      email: true,
      equipo_id: true,
      equipo: {
        select: {
          id: true,
          nombre: true
        }
      }
    }
  })
  
  console.log('\n=== EQUIROZ DATA ===')
  console.log('User ID:', equiroz?.id)
  console.log('equipo_id field:', equiroz?.equipo_id)
  console.log('Actual team:', equiroz?.equipo?.nombre)
  
  // Now check which teams the API would return equiroz in
  const allTeams = await prisma.equipo.findMany({
    where: {
      activo: true,
      organizacion_id: equiroz?.organizacion_id || ''
    },
    select: {
      id: true,
      nombre: true,
      usuarios: {
        where: {
          email: 'equiroz@gux.tech'
        },
        select: {
          id: true,
          email: true
        }
      }
    }
  })
  
  console.log('\n=== TEAMS CONTAINING EQUIROZ ===')
  allTeams.forEach(team => {
    if (team.usuarios.length > 0) {
      console.log(`Team: ${team.nombre} (${team.id})`)
      console.log(`  - Contains equiroz: YES`)
    }
  })
  
  await prisma.$disconnect()
}

main()
