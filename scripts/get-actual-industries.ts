#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function getActualIndustries() {
  console.log('🔍 Getting actual industries from empresas...\n')

  try {
    // Get all unique industries from empresas
    const empresas = await prisma.cliente.findMany({
      where: {
        razon_social: { not: null }, // Only companies
        industry: { not: null }
      },
      select: {
        industry: true
      }
    })

    const uniqueIndustries = [...new Set(empresas.map(e => e.industry).filter(Boolean))].sort()
    
    console.log(`📊 Found ${uniqueIndustries.length} unique industries in database:`)
    uniqueIndustries.forEach(industry => {
      console.log(`   - "${industry}"`)
    })
    
    console.log('\n📝 SelectItems for dropdown:')
    uniqueIndustries.forEach(industry => {
      console.log(`<SelectItem value="${industry}">${industry}</SelectItem>`)
    })

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

getActualIndustries()