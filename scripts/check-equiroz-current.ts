import { prisma } from '../lib/prisma'

async function main() {
  const equiroz = await prisma.usuario.findUnique({
    where: { email: 'equiroz@gux.tech' },
    include: {
      equipo: true
    }
  })
  
  console.log('\nequiroz@gux.tech current status:')
  console.log('Team ID:', equiroz?.equipo_id)
  console.log('Team Name:', equiroz?.equipo?.nombre)
  console.log('Team Active:', equiroz?.equipo?.activo)
  console.log('User Active:', equiroz?.activo)
  
  await prisma.$disconnect()
}

main()
