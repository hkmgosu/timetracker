import { prisma } from '../lib/prisma'

async function fixCompanyProperly() {
  try {
    console.log('🔧 Fixing company with clean data...\n')
    
    const companyId = '3088db91-bee9-48b4-9484-06cc700f1fa4'
    
    // Update with clean, proper data
    const updatedCompany = await prisma.cliente.update({
      where: { id: companyId },
      data: {
        email: 'contacto@empresaprueba.com',
        phone: '+56912345678',
        website: 'https://empresaprueba.com',
        industry: 'Tecnología',
        address: 'Av. Test 123, Santiago',
        currency: 'CLP',
        hourly_rate: 333.00,
        contract_type: 'Temporal',
        contract_end_date: new Date('2025-10-11'),
        client_commitment: 'Compromiso ejemplo para cliente',
        client_type: 'Recurrente',
        descripcion: 'Empresa de prueba con datos estructurados y limpios',
        updated_at: new Date()
      }
    })
    
    console.log('✅ Company fixed successfully!')
    console.log(`   Name: ${updatedCompany.nombre}`)
    console.log(`   Email: ${updatedCompany.email}`)
    console.log(`   Phone: ${updatedCompany.phone}`)
    console.log(`   Website: ${updatedCompany.website}`)
    console.log(`   Industry: ${updatedCompany.industry}`)
    console.log(`   Address: ${updatedCompany.address}`)
    console.log(`   Currency: ${updatedCompany.currency}`)
    console.log(`   Hourly Rate: ${updatedCompany.hourly_rate}`)
    console.log(`   Contract Type: ${updatedCompany.contract_type}`)
    console.log(`   Contract End Date: ${updatedCompany.contract_end_date}`)
    console.log(`   Description: ${updatedCompany.descripcion}`)
    
    console.log('\n🎯 Now try editing this company in the frontend!')
    
  } catch (error) {
    console.error('Error fixing company:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixCompanyProperly()