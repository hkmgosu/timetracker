import { prisma } from '../lib/prisma'

function extractFromDescription(description: string, field: string): string {
  if (!description) return ''
  const regex = new RegExp(`${field}: (.*?)(?:\\. (?:[A-Z]|Contrato)|$)`)
  const match = description.match(regex)
  return match ? match[1].trim() : ''
}

async function migratePeopleData() {
  try {
    console.log('🔄 Migrating people data from description to database columns...\n')
    
    const orgId = '20da34d4-8698-43ff-802a-55b0264d2943'
    
    // Find all people with structured data in description
    const peopleToMigrate = await prisma.cliente.findMany({
      where: {
        organizacion_id: orgId,
        razon_social: null, // Es persona
        activo: true,
        OR: [
          { descripcion: { contains: 'Email:' } },
          { descripcion: { contains: 'Teléfono:' } },
          { descripcion: { contains: 'Cargo:' } }
        ]
      }
    })
    
    console.log(`📋 Found ${peopleToMigrate.length} people to migrate:\n`)
    
    for (const person of peopleToMigrate) {
      console.log(`👤 Migrating: ${person.nombre}`)
      console.log(`   Current description: ${person.descripcion}`)
      
      // Extract structured data
      const email = extractFromDescription(person.descripcion || '', 'Email')
      const phone = extractFromDescription(person.descripcion || '', 'Teléfono')
      const cargo = extractFromDescription(person.descripcion || '', 'Cargo')
      const tipo = extractFromDescription(person.descripcion || '', 'Tipo')
      
      console.log(`   Extracted - Email: ${email}, Phone: ${phone}, Cargo: ${cargo}, Tipo: ${tipo}`)
      
      // Clean description - remove structured data, keep only company associations and free text
      let cleanDescription = person.descripcion || ''
      
      // Remove structured patterns but keep company associations
      cleanDescription = cleanDescription
        .replace(/Cargo: [^.]*\.\s*/g, '')
        .replace(/Email: [^.]*\.\s*/g, '')
        .replace(/Teléfono: [^.]*\.\s*/g, '')
        .replace(/Tipo: [^.]*\.\s*/g, '')
        .replace(/^\s*\.\s*/, '') // Remove leading dots
        .trim()
      
      // If only company association remains, make it cleaner
      if (cleanDescription.includes('Asociado a empresa:')) {
        // Keep company association as is
      } else if (!cleanDescription || cleanDescription === '.') {
        cleanDescription = `Contacto - ${cargo || 'Sin cargo especificado'}`
      }
      
      // Update the person record
      const updatedPerson = await prisma.cliente.update({
        where: { id: person.id },
        data: {
          email: email || null,
          phone: phone || null,
          // Store position/cargo in industry field for people (reusing field)
          industry: cargo || null,
          // Store client type  
          client_type: tipo || 'Recurrente',
          // Clean description
          descripcion: cleanDescription,
          updated_at: new Date()
        }
      })
      
      console.log(`   ✅ Updated: Email=${updatedPerson.email}, Phone=${updatedPerson.phone}`)
      console.log(`   ✅ New description: "${updatedPerson.descripcion}"`)
      console.log('   ───────────────────────\n')
    }
    
    console.log('🎯 Migration complete! Now company contact lists should show clean data.')
    
  } catch (error) {
    console.error('Error migrating people data:', error)
  } finally {
    await prisma.$disconnect()
  }
}

migratePeopleData()