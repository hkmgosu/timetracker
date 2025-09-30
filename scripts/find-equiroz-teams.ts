import { prisma } from '../lib/prisma'

async function main() {
  // Get equiroz
  const equiroz = await prisma.usuario.findUnique({
    where: { email: 'equiroz@gux.tech' }
  })
  
  if (!equiroz) {
    console.log('equiroz not found')
    return
  }
  
  console.log('\n=== EQUIROZ INFO ===')
  console.log('User ID:', equiroz.id)
  console.log('equipo_id:', equiroz.equipo_id)
  console.log('organizacion_id:', equiroz.organizacion_id)
  
  // Get the team that equiroz.equipo_id points to
  if (equiroz.equipo_id) {
    const team = await prisma.equipo.findUnique({
      where: { id: equiroz.equipo_id }
    })
    console.log('\nTeam from equipo_id:', team?.nombre, `(${team?.id})`)
  }
  
  // Check all teams in the organization
  const allTeams = await prisma.equipo.findMany({
    where: {
      organizacion_id: equiroz.organizacion_id,
      activo: true
    },
    select: {
      id: true,
      nombre: true
    }
  })
  
  console.log('\n=== ALL TEAMS IN ORG ===')
  for (const team of allTeams) {
    // Check if equiroz would appear in this team's usuarios
    const membersCount = await prisma.usuario.count({
      where: {
        equipo_id: team.id,
        email: 'equiroz@gux.tech'
      }
    })
    console.log(`${team.nombre}: ${membersCount > 0 ? 'YES' : 'NO'}`)
  }
  
  await prisma.$disconnect()
}

main()
