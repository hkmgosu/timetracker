#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkCurrentIndustries() {
  console.log('🔍 Checking current industry and position values in PostgreSQL...\n')

  try {
    // Check empresas (companies) with industry field
    const empresasWithIndustry = await prisma.cliente.findMany({
      where: {
        razon_social: { not: null }, // Only companies
        industry: { not: null }
      },
      select: {
        nombre: true,
        industry: true
      }
    })

    console.log(`📊 Empresas with industry field: ${empresasWithIndustry.length}`)
    
    // Get unique industries for empresas
    const uniqueIndustries = [...new Set(empresasWithIndustry.map(e => e.industry).filter(Boolean))]
    console.log('\n🏭 Unique industries for empresas:')
    uniqueIndustries.forEach(industry => {
      console.log(`   - ${industry}`)
    })

    // Show sample empresas with industries
    console.log('\n📋 Sample empresas with industries:')
    empresasWithIndustry.slice(0, 10).forEach(empresa => {
      console.log(`   - ${empresa.nombre}: ${empresa.industry}`)
    })

    // Check personas with posicion field
    const personasWithPosicion = await prisma.cliente.findMany({
      where: {
        razon_social: null, // Only personas
        posicion: { not: null }
      },
      select: {
        nombre: true,
        posicion: true
      }
    })

    console.log(`\n📊 Personas with posicion field: ${personasWithPosicion.length}`)
    
    // Get unique positions
    const uniquePositions = [...new Set(personasWithPosicion.map(p => p.posicion).filter(Boolean))]
    console.log('\n👤 Unique positions for personas:')
    uniquePositions.forEach(position => {
      console.log(`   - ${position}`)
    })

    // Check client_type values
    const clientTypes = await prisma.cliente.groupBy({
      by: ['client_type'],
      _count: true
    })

    console.log('\n📊 Client type distribution:')
    clientTypes.forEach(ct => {
      console.log(`   - ${ct.client_type || 'null'}: ${ct._count} records`)
    })

    // Check if we have proper empresa-persona relationships
    const personasWithEmpresa = await prisma.cliente.count({
      where: {
        razon_social: null,
        empresa_id: { not: null }
      }
    })

    console.log(`\n🔗 Personas with empresa association: ${personasWithEmpresa}`)

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCurrentIndustries()