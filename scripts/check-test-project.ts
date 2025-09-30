import { prisma } from '../lib/prisma'

async function main() {
  const project = await prisma.proyecto.findFirst({
    where: { nombre: { contains: 'Test 2909-1' } },
    include: { cliente: true, equipo: true }
  })

  console.log('\n=== PROJECT DETAILS ===')
  console.log('Project:', project?.nombre)
  console.log('Client:', project?.cliente?.nombre)
  console.log('Team:', project?.equipo?.nombre)
  console.log('Project ID:', project?.id)
  console.log('Client ID:', project?.cliente_id)
  console.log('Team ID:', project?.equipo_id)

  await prisma.$disconnect()
}

main()