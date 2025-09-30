import { prisma } from '../lib/prisma'

async function fixPeopleDescriptions() {
  try {
    console.log('🔧 Fixing people descriptions...\n')
    
    // Fix the specific people records
    const updates = [
      {
        id: '9d076293-0dc5-4f9a-8c15-201ae9fc6252',
        name: '444456789 444456789',
        descripcion: 'Asociado a empresa: Empresa de Prueba Tech S.A.'
      },
      // Get the other person ID
    ]
    
    // First get the other person
    const erickPerson = await prisma.cliente.findFirst({
      where: {
        nombre: 'Erick Contacto',
        razon_social: null
      }
    })
    
    if (erickPerson) {
      updates.push({
        id: erickPerson.id,
        name: 'Erick Contacto',
        descripcion: 'Contacto de prueba - Test position'
      })
    }
    
    for (const update of updates) {
      await prisma.cliente.update({
        where: { id: update.id },
        data: {
          descripcion: update.descripcion,
          updated_at: new Date()
        }
      })
      
      console.log(`✅ Fixed ${update.name}: "${update.descripcion}"`)
    }
    
    console.log('\n🎯 All people descriptions are now clean!')
    
  } catch (error) {
    console.error('Error fixing descriptions:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixPeopleDescriptions()