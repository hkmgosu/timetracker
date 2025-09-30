import { prisma } from '../lib/prisma'

async function checkPeopleWithCompanyAssociations() {
  try {
    console.log('🔍 Checking people associated with companies...\n')
    
    const orgId = '20da34d4-8698-43ff-802a-55b0264d2943'
    
    // Find people who have company associations in their description
    const associatedPeople = await prisma.cliente.findMany({
      where: {
        organizacion_id: orgId,
        razon_social: null, // Es persona
        activo: true,
        descripcion: {
          contains: 'Asociado a empresa:'
        }
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        email: true,
        phone: true
      }
    })
    
    console.log(`Found ${associatedPeople.length} people with company associations:\n`)
    
    associatedPeople.forEach((person, index) => {
      console.log(`👤 Person ${index + 1}: ${person.nombre}`)
      console.log(`   ID: ${person.id}`)
      console.log(`   Email (DB): ${person.email || 'NULL'}`)
      console.log(`   Phone (DB): ${person.phone || 'NULL'}`)
      console.log(`   Description: ${person.descripcion}`)
      
      // Check if this person has structured data in description
      if (person.descripcion?.includes('Email:') || person.descripcion?.includes('Teléfono:')) {
        console.log('   ⚠️  This person has structured data in description that should be migrated!')
      }
      console.log('   ───────────────────────\n')
    })
    
    // Also check people with Email/Phone patterns in description (even without company association)
    const peopleWithStructuredData = await prisma.cliente.findMany({
      where: {
        organizacion_id: orgId,
        razon_social: null,
        activo: true,
        OR: [
          { descripcion: { contains: 'Email:' } },
          { descripcion: { contains: 'Teléfono:' } },
          { descripcion: { contains: 'Cargo:' } }
        ]
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        email: true,
        phone: true
      },
      take: 5
    })
    
    console.log(`\n📋 Found ${peopleWithStructuredData.length} people with structured data in description:\n`)
    
    peopleWithStructuredData.forEach((person, index) => {
      console.log(`👤 Person ${index + 1}: ${person.nombre}`)
      console.log(`   Description contains structured data: ${person.descripcion?.substring(0, 100)}...`)
      console.log(`   DB Email: ${person.email || 'NULL'}`)
      console.log(`   DB Phone: ${person.phone || 'NULL'}`)
    })
    
  } catch (error) {
    console.error('Error checking people:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkPeopleWithCompanyAssociations()