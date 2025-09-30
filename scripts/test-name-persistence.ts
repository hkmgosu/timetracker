#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testNamePersistence() {
  console.log('🧪 Testing firstName/lastName persistence...')
  
  try {
    // Find a test persona to update
    const testPersona = await prisma.cliente.findFirst({
      where: { 
        razon_social: null,
        nombre: { contains: 'Erick' }
      }
    })
    
    if (!testPersona) {
      console.log('❌ No test persona found')
      return
    }
    
    console.log('📋 Test Setup:')
    console.log(`   - Persona: ${testPersona.nombre}`)
    console.log(`   - Current first_name: ${testPersona.first_name || 'NULL'}`)
    console.log(`   - Current last_name: ${testPersona.last_name || 'NULL'}`)
    
    // Test case: Update with firstName containing spaces
    const testFirstName = "Erick 44"
    const testLastName = "Contacto 23"
    
    const updated = await prisma.cliente.update({
      where: { id: testPersona.id },
      data: { 
        first_name: testFirstName,
        last_name: testLastName,
        nombre: `${testFirstName} ${testLastName}`
      }
    })
    
    console.log('\n✅ Updated persona:')
    console.log(`   - first_name: "${updated.first_name}"`)
    console.log(`   - last_name: "${updated.last_name}"`)
    console.log(`   - nombre (full): "${updated.nombre}"`)
    
    // Test API transformation logic
    const apiFirstName = updated.first_name || updated.nombre.split(' ')[0] || updated.nombre
    const apiLastName = updated.last_name || updated.nombre.split(' ').slice(1).join(' ') || ''
    
    console.log('\n🔄 API transformation result:')
    console.log(`   - API firstName: "${apiFirstName}"`)
    console.log(`   - API lastName: "${apiLastName}"`)
    
    // Verify the fix works
    if (apiFirstName === testFirstName && apiLastName === testLastName) {
      console.log('\n🎉 SUCCESS: Name fields persist correctly!')
      console.log('   - firstName maintains spaces: ✅')
      console.log('   - lastName maintains complete text: ✅')
    } else {
      console.log('\n❌ FAILED: Name fields not persisting correctly')
      console.log(`   - Expected firstName: "${testFirstName}"`)
      console.log(`   - Got firstName: "${apiFirstName}"`)
      console.log(`   - Expected lastName: "${testLastName}"`)
      console.log(`   - Got lastName: "${apiLastName}"`)
    }
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testNamePersistence()