import { prisma } from '../lib/prisma'

async function testClientCRUDFlow() {
  try {
    console.log('🔍 Testing Client CRUD Flow...\n')

    // 1. Find a test person with email
    const testPerson = await prisma.cliente.findFirst({
      where: {
        organizacion_id: 'a7c4f5a9-0d8b-4e9f-b2a7-6f8c9e1d3b5a',
        razon_social: null, // Solo personas
        descripcion: {
          contains: 'Email:'
        }
      },
      orderBy: {
        updated_at: 'desc'
      }
    })

    if (testPerson) {
      console.log('📋 Found test person:')
      console.log('ID:', testPerson.id)
      console.log('Name:', testPerson.nombre)
      console.log('Description:', testPerson.descripcion)
      console.log('')
      
      // Extract fields using the current regex pattern
      const extractFromDescription = (description: string, field: string): string => {
        const regex = new RegExp(`${field}: (.*?)(?:\\. (?:[A-Z]|Contrato)|$)`)
        const match = description.match(regex)
        console.log(`🔍 Extracting ${field}:`)
        console.log(`  - Regex: ${regex}`)
        console.log(`  - Match: ${match ? match[1] : 'null'}`)
        return match ? match[1].trim() : ''
      }
      
      console.log('\n📝 Field extraction tests:')
      const email = extractFromDescription(testPerson.descripcion || '', 'Email')
      const phone = extractFromDescription(testPerson.descripcion || '', 'Teléfono')
      const cargo = extractFromDescription(testPerson.descripcion || '', 'Cargo')
      const tipo = extractFromDescription(testPerson.descripcion || '', 'Tipo')
      
      console.log('\nExtracted values:')
      console.log('Email:', email)
      console.log('Phone:', phone)
      console.log('Cargo:', cargo)
      console.log('Tipo:', tipo)
    } else {
      console.log('❌ No test person found with email in description')
    }

    // 2. Check recently created persons
    console.log('\n\n📋 Recently created/updated persons:')
    const recentPeople = await prisma.cliente.findMany({
      where: {
        organizacion_id: 'a7c4f5a9-0d8b-4e9f-b2a7-6f8c9e1d3b5a',
        razon_social: null
      },
      orderBy: {
        updated_at: 'desc'
      },
      take: 3
    })

    for (const person of recentPeople) {
      console.log(`\n👤 ${person.nombre}`)
      console.log('ID:', person.id)
      console.log('Created:', person.created_at.toISOString())
      console.log('Updated:', person.updated_at.toISOString())
      console.log('Description:', person.descripcion?.substring(0, 200))
    }

    // 3. Test description format for a new person
    console.log('\n\n📝 Testing description format for new person:')
    const testDescription = 'Cargo: Developer. Email: test@example.com. Teléfono: +56912345678. Tipo: Recurrente'
    console.log('Test description:', testDescription)
    
    const extractFromDescription = (description: string, field: string): string => {
      const regex = new RegExp(`${field}: (.*?)(?:\\. (?:[A-Z]|Contrato)|$)`)
      const match = description.match(regex)
      return match ? match[1].trim() : ''
    }
    
    console.log('\nExtracted from test:')
    console.log('Email:', extractFromDescription(testDescription, 'Email'))
    console.log('Phone:', extractFromDescription(testDescription, 'Teléfono'))
    console.log('Cargo:', extractFromDescription(testDescription, 'Cargo'))
    console.log('Tipo:', extractFromDescription(testDescription, 'Tipo'))

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testClientCRUDFlow()