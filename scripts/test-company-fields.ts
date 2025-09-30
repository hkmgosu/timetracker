import { prisma } from '../lib/prisma'

async function testCompanyFields() {
  try {
    console.log('🔍 Testing company database fields...\n')
    
    // Get a few companies with the new fields
    const companies = await prisma.cliente.findMany({
      where: {
        organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
        razon_social: { not: null },
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        phone: true,
        website: true,
        currency: true,
        hourly_rate: true,
        contract_type: true,
        contract_end_date: true,
        client_commitment: true,
        descripcion: true
      },
      take: 3
    })
    
    console.log(`Found ${companies.length} companies:\n`)
    
    companies.forEach((company, index) => {
      console.log(`📋 Company ${index + 1}: ${company.nombre}`)
      console.log(`   ID: ${company.id}`)
      console.log(`   Email: ${company.email || 'NULL'}`)
      console.log(`   Phone: ${company.phone || 'NULL'}`)
      console.log(`   Website: ${company.website || 'NULL'}`)
      console.log(`   Currency: ${company.currency || 'NULL'}`)
      console.log(`   Hourly Rate: ${company.hourly_rate || 'NULL'}`)
      console.log(`   Contract Type: ${company.contract_type || 'NULL'}`)
      console.log(`   Contract End Date: ${company.contract_end_date || 'NULL'}`)
      console.log(`   Client Commitment: ${company.client_commitment || 'NULL'}`)
      console.log(`   Description: ${company.descripcion || 'NULL'}`)
      console.log('   ───────────────────────\n')
    })
    
  } catch (error) {
    console.error('Error testing company fields:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testCompanyFields()