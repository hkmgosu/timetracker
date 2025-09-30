import { prisma } from '../lib/prisma'

async function main() {
  const adminUser = await prisma.usuario.findUnique({
    where: { email: 'admin@gux.tech' }
  })
  
  // Find the NEW empty Startups team (the one created recently)
  const newStartups = await prisma.equipo.findFirst({
    where: {
      nombre: 'Startups',
      organizacion_id: adminUser?.organizacion_id,
      activo: true,
      created_at: {
        gte: new Date('2025-09-29') // Created today
      }
    },
    include: {
      usuarios: true
    }
  })
  
  if (newStartups && newStartups.usuarios.length === 0) {
    console.log(`Deleting empty Startups team: ${newStartups.id}`)
    await prisma.equipo.update({
      where: { id: newStartups.id },
      data: { activo: false }
    })
    console.log('✅ Empty Startups team soft-deleted')
  } else {
    console.log('No empty recent Startups team found')
  }
  
  await prisma.$disconnect()
}

main()
