import { prisma } from '../lib/prisma'

async function createTestCompany() {
  try {
    console.log('🏢 Creating test company with complete data...\n')
    
    // Create a company with all the new fields populated
    const testCompany = await prisma.cliente.create({
      data: {
        nombre: 'Test Company DB Fields',
        slug: 'test-company-db-fields',
        razon_social: 'Test Company DB Fields SpA',
        rut: '12.345.678-9',
        descripcion: 'Company created to test database fields functionality',
        
        // Contact information
        email: 'contact@testcompany.com',
        phone: '+56987654321',
        website: 'https://testcompany.com',
        address: 'Av. Test 123, Santiago, Chile',
        industry: 'Technology',
        
        // Contract/business information
        currency: 'USD',
        hourly_rate: 85.50,
        contract_type: 'Temporal',
        contract_end_date: new Date('2024-12-31'),
        client_commitment: 'Monthly deliverable of 160 hours with detailed reports',
        client_type: 'Recurrente',
        
        // Standard fields
        organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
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
        client_type: true
      }
    })
    
    console.log('✅ Test company created successfully!')
    console.log(`📋 Company: ${testCompany.nombre}`)
    console.log(`   ID: ${testCompany.id}`)
    console.log(`   Email: ${testCompany.email}`)
    console.log(`   Phone: ${testCompany.phone}`)
    console.log(`   Website: ${testCompany.website}`)
    console.log(`   Currency: ${testCompany.currency}`)
    console.log(`   Hourly Rate: $${testCompany.hourly_rate}`)
    console.log(`   Contract Type: ${testCompany.contract_type}`)
    console.log(`   Contract End Date: ${testCompany.contract_end_date}`)
    console.log(`   Client Commitment: ${testCompany.client_commitment}`)
    console.log(`   Client Type: ${testCompany.client_type}`)
    
    console.log('\n🎯 Test this company ID in the frontend:', testCompany.id)
    
  } catch (error) {
    console.error('Error creating test company:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createTestCompany()