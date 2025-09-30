import { prisma } from '../lib/prisma'

async function main() {
  const equiroz = await prisma.usuario.findUnique({
    where: { email: 'equiroz@gux.tech' },
    include: { equipo: true }
  })
  
  console.log('\nBefore clearing:')
  console.log('equipo_id:', equiroz?.equipo_id)
  console.log('Team:', equiroz?.equipo?.nombre)
  console.log('Team active:', equiroz?.equipo?.activo)
  
  // Clear the team assignment
  await prisma.usuario.update({
    where: { email: 'equiroz@gux.tech' },
    data: { equipo_id: null }
  })
  
  console.log('\n✅ Cleared equiroz@gux.tech team assignment')
  console.log('Now you can add them to any team')
  
  await prisma.$disconnect()
}

main()
