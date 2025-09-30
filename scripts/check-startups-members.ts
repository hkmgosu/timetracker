import { prisma } from '../lib/prisma'

async function main() {
  // Find Startups team
  const startupsTeam = await prisma.equipo.findFirst({
    where: {
      nombre: 'Startups',
      activo: true
    },
    include: {
      usuarios: {
        where: {
          activo: true
        },
        select: {
          id: true,
          nombre: true,
          apellido: true,
          email: true,
          rol: true,
          equipo_id: true
        }
      }
    }
  })
  
  console.log('\n=== STARTUPS TEAM ===')
  console.log('Team ID:', startupsTeam?.id)
  console.log('Team Name:', startupsTeam?.nombre)
  console.log('Members count:', startupsTeam?.usuarios.length)
  console.log('\nMembers:')
  startupsTeam?.usuarios.forEach(member => {
    console.log(`- ${member.nombre} ${member.apellido} (${member.email})`)
    console.log(`  User ID: ${member.id}`)
    console.log(`  equipo_id: ${member.equipo_id}`)
    console.log(`  Role: ${member.rol}`)
  })
  
  await prisma.$disconnect()
}

main()
