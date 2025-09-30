#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupUnusedTables() {
  console.log('🔍 Checking unused tables...\n')

  try {
    // Check ContactoEmpresa table
    const contactoEmpresaCount = await prisma.contactoEmpresa.count()
    console.log(`📊 ContactoEmpresa table has ${contactoEmpresaCount} records`)

    // Check Contacto table
    const contactoCount = await prisma.contacto.count()
    console.log(`📊 Contacto table has ${contactoCount} records`)

    if (contactoEmpresaCount === 0 && contactoCount === 0) {
      console.log('\n✅ Both tables are empty and can be safely deleted')
      console.log('\n📝 To remove these tables from the database:')
      console.log('1. Remove the models from prisma/schema.prisma')
      console.log('2. Run: npx prisma migrate dev --name remove-unused-contact-tables')
      console.log('3. Update any API code that references these tables')
    } else {
      console.log('\n⚠️  Tables contain data:')
      if (contactoEmpresaCount > 0) {
        console.log(`   - ContactoEmpresa: ${contactoEmpresaCount} records`)
        const samples = await prisma.contactoEmpresa.findMany({ take: 3 })
        console.log('   Sample data:', samples)
      }
      if (contactoCount > 0) {
        console.log(`   - Contacto: ${contactoCount} records`)
        const samples = await prisma.contacto.findMany({ take: 3 })
        console.log('   Sample data:', samples)
      }
      console.log('\nMigration may be needed before removing these tables.')
    }

    // Check if Cliente table has empresa_id relationships
    const clientesWithEmpresa = await prisma.cliente.count({
      where: {
        empresa_id: { not: null }
      }
    })
    console.log(`\n📊 Clientes with empresa_id set: ${clientesWithEmpresa} records`)
    
    // Check for any personas without empresa associations
    const personasSinEmpresa = await prisma.cliente.count({
      where: {
        razon_social: null,  // Is a person
        empresa_id: null     // No company association
      }
    })
    console.log(`📊 Personas without empresa association: ${personasSinEmpresa} records`)

  } catch (error) {
    console.error('❌ Error checking tables:', error)
  } finally {
    await prisma.$disconnect()
  }
}

cleanupUnusedTables()