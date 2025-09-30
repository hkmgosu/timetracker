import { prisma } from '../lib/prisma'

async function checkLaura() {
  try {
    console.log('🔍 Searching for "Laura" in database...')
    
    // Search in clients table for people (razon_social is null)
    const peopleWithLaura = await prisma.cliente.findMany({
      where: {
        razon_social: null, // People don't have razon_social
        nombre: {
          contains: 'Laura',
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        activo: true,
        organizacion_id: true
      }
    })

    console.log('👥 People with "Laura" in name:', peopleWithLaura.length)
    peopleWithLaura.forEach(person => {
      console.log(`  - ${person.nombre} (${person.activo ? 'Active' : 'Inactive'})`)
    })

    // Search in contacts table
    const contactsWithLaura = await prisma.contacto.findMany({
      where: {
        OR: [
          { nombre: { contains: 'Laura', mode: 'insensitive' } },
          { apellido: { contains: 'Laura', mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        activo: true
      }
    })

    console.log('📞 Contacts with "Laura":', contactsWithLaura.length)
    contactsWithLaura.forEach(contact => {
      console.log(`  - ${contact.nombre} ${contact.apellido} (${contact.activo ? 'Active' : 'Inactive'})`)
    })

    // Show some sample people names to test search with
    const samplePeople = await prisma.cliente.findMany({
      where: {
        razon_social: null,
        activo: true
      },
      select: {
        nombre: true
      },
      take: 10
    })

    console.log('\n📝 Sample active people names for testing search:')
    samplePeople.forEach(person => {
      console.log(`  - ${person.nombre}`)
    })

  } catch (error) {
    console.error('Error checking database:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkLaura()