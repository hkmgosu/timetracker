import { prisma } from '../lib/prisma'

async function main() {
  const user = await prisma.usuario.findUnique({
    where: { email: 'equiroz@gux.tech' },
    include: { equipo: true }
  })
  
  console.log('\nequiroz@gux.tech data:')
  console.log('User ID:', user?.id)
  console.log('Team ID (equipo_id):', user?.equipo_id)
  console.log('Team Name:', user?.equipo?.nombre)
  
  const matador = await prisma.usuario.findUnique({
    where: { email: 'matador@chile.cl' },
    include: { equipo: true }
  })
  
  console.log('\nmatador@chile.cl data:')
  console.log('User ID:', matador?.id)
  console.log('Team ID (equipo_id):', matador?.equipo_id)
  console.log('Team Name:', matador?.equipo?.nombre)
  
  await prisma.$disconnect()
}

main()
