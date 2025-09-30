#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testCompanyPersonas() {
  console.log('🧪 Testing specific company with associated personas...\n')

  try {
    // Find a company with associated personas
    const companiesWithPersonas = await prisma.cliente.findMany({
      where: {
        razon_social: { not: null }, // Only companies
      },
      include: {
        _count: {
          select: {
            personas: true
          }
        },
        personas: {
          select: {
            id: true,
            nombre: true,
            email: true,
            phone: true,
            posicion: true
          }
        }
      },
      orderBy: {
        personas: {
          _count: 'desc'
        }
      },
      take: 3
    })

    console.log('🏢 Companies with most associated personas:')
    companiesWithPersonas.forEach(company => {
      console.log(`\n📊 ${company.nombre} (${company.industry || 'Sin industria'})`)
      console.log(`   - ID: ${company.id}`)
      console.log(`   - Personas count: ${company._count.personas}`)
      
      if (company.personas.length > 0) {
        console.log('   - Associated personas:')
        company.personas.forEach(persona => {
          console.log(`     • ${persona.nombre} (${persona.posicion || 'Sin posición'}) - ${persona.email || 'Sin email'}`)
        })
      } else {
        console.log('   - No personas found')
      }
    })

    // Test API response for first company
    if (companiesWithPersonas.length > 0) {
      const testCompany = companiesWithPersonas[0]
      console.log(`\n🔧 Testing API response for: ${testCompany.nombre}`)
      
      // Simulate API response transformation
      const contacts = testCompany.personas?.map(persona => ({
        id: persona.id,
        name: persona.nombre,
        position: persona.posicion || 'Sin cargo',
        email: persona.email || '',
        phone: persona.phone || ''
      })) || []
      
      console.log('📝 API contacts response would be:')
      contacts.forEach(contact => {
        console.log(`   • ${contact.name} (${contact.position}) - ${contact.email}`)
      })
    }

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testCompanyPersonas()