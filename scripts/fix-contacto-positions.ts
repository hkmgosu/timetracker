#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixContactoPositions() {
  console.log('🔧 Fixing "Contacto" positions in personas...\n')

  try {
    // Check current position distribution
    const personas = await prisma.cliente.findMany({
      where: { razon_social: null },
      select: { id: true, nombre: true, posicion: true }
    })

    const contactoPersonas = personas.filter(p => p.posicion === 'Contacto')
    const nullPersonas = personas.filter(p => p.posicion === null)
    const validPersonas = personas.filter(p => p.posicion && p.posicion !== 'Contacto')

    console.log(`📊 Current position status:`)
    console.log(`   - With "Contacto": ${contactoPersonas.length}`)
    console.log(`   - With NULL: ${nullPersonas.length}`)
    console.log(`   - With valid positions: ${validPersonas.length}`)

    if (validPersonas.length > 0) {
      console.log('\n✅ Valid positions found:')
      validPersonas.forEach(p => {
        console.log(`   - ${p.nombre}: ${p.posicion}`)
      })
    }

    console.log('\n🤔 "Contacto" is not a real job position - it was a generic label.')
    console.log('Options:')
    console.log('1. Set all "Contacto" to NULL (let users fill in real positions)')
    console.log('2. Keep "Contacto" as a placeholder')
    console.log('3. Set to a generic position like "Contacto de Empresa"')

    // Option 1: Clear "Contacto" positions to NULL
    console.log('\n💡 Recommended: Clear "Contacto" to NULL so users can set real positions')
    
    if (process.argv[2] === '--fix') {
      console.log('\n🔄 Clearing "Contacto" positions to NULL...')
      
      const updated = await prisma.cliente.updateMany({
        where: {
          razon_social: null,
          posicion: 'Contacto'
        },
        data: {
          posicion: null
        }
      })
      
      console.log(`✅ Updated ${updated.count} personas: "Contacto" → NULL`)
      console.log('Users can now set proper job positions like "CEO", "Gerente", etc.')
    } else {
      console.log('\n📝 To apply the fix, run: npm run tsx scripts/fix-contacto-positions.ts --fix')
    }

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixContactoPositions()