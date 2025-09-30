#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testPersonaCompanyAssociation() {
  console.log('🧪 Testing persona-empresa association workflow...')
  
  try {
    // Find a test persona to update
    const testPersona = await prisma.cliente.findFirst({
      where: { 
        razon_social: null,
        nombre: { contains: 'Juan' }
      }
    })
    
    if (!testPersona) {
      console.log('❌ No test persona found')
      return
    }
    
    // Find a test company
    const testCompany = await prisma.cliente.findFirst({
      where: { 
        razon_social: { not: null }
      }
    })
    
    if (!testCompany) {
      console.log('❌ No test company found')
      return
    }
    
    console.log('📋 Test Setup:')
    console.log(`   - Persona: ${testPersona.nombre} (ID: ${testPersona.id})`)
    console.log(`   - Current empresa_id: ${testPersona.empresa_id || 'NULL'}`)
    console.log(`   - Company: ${testCompany.nombre} (ID: ${testCompany.id})`)
    
    // Update persona with company association
    const updated = await prisma.cliente.update({
      where: { id: testPersona.id },
      data: { empresa_id: testCompany.id },
      include: {
        empresa: {
          select: { id: true, nombre: true }
        }
      }
    })
    
    console.log('\n✅ Association created:')
    console.log(`   - Persona: ${updated.nombre}`)
    console.log(`   - Now associated with: ${updated.empresa?.nombre}`)
    console.log(`   - empresa_id: ${updated.empresa_id}`)
    
    // Verify it shows up in company's personas
    const companyWithPersonas = await prisma.cliente.findUnique({
      where: { id: testCompany.id },
      include: {
        personas: {
          select: { id: true, nombre: true }
        }
      }
    })
    
    console.log('\n🔗 Company side verification:')
    console.log(`   - Company: ${companyWithPersonas?.nombre}`)
    console.log(`   - Associated personas: ${companyWithPersonas?.personas.length || 0}`)
    companyWithPersonas?.personas.forEach(p => {
      console.log(`     * ${p.nombre}`)
    })
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testPersonaCompanyAssociation()