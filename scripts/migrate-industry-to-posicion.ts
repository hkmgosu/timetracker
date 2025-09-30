#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function migrateIndustryToPosicion() {
  console.log('🔄 Migrating cargo data from industry to posicion field...\n')

  try {
    // Find all personas (razon_social is null) that have industry field set
    const personasWithIndustry = await prisma.cliente.findMany({
      where: {
        razon_social: null, // Only personas
        industry: { not: null }
      }
    })

    console.log(`📊 Found ${personasWithIndustry.length} personas with industry field to migrate\n`)

    let migrated = 0

    for (const persona of personasWithIndustry) {
      // Move industry to posicion for personas
      await prisma.cliente.update({
        where: { id: persona.id },
        data: {
          posicion: persona.industry,
          industry: null // Clear industry field for personas
        }
      })
      
      console.log(`✅ Migrated: ${persona.nombre} - ${persona.industry} -> posicion`)
      migrated++
    }

    console.log(`\n📊 Migration Summary:`)
    console.log(`   - Migrated: ${migrated} personas`)

    // Check final state
    const personasWithPosicion = await prisma.cliente.count({
      where: {
        razon_social: null,
        posicion: { not: null }
      }
    })
    
    const empresasWithIndustry = await prisma.cliente.count({
      where: {
        razon_social: { not: null },
        industry: { not: null }
      }
    })
    
    console.log(`\n📊 Final State:`)
    console.log(`   - Personas with posicion: ${personasWithPosicion} records`)
    console.log(`   - Empresas with industry: ${empresasWithIndustry} records`)
    
    console.log('\n✅ Migration complete!')

  } catch (error) {
    console.error('❌ Error during migration:', error)
  } finally {
    await prisma.$disconnect()
  }
}

migrateIndustryToPosicion()