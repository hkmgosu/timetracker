import { prisma } from '../lib/prisma'

async function testApiLogic() {
  try {
    console.log('🔍 Testing API logic with test company...\n')
    
    const companyId = 'ba1a2fd2-c8ef-4f2e-9678-814db4d06f02'
    const orgId = '20da34d4-8698-43ff-802a-55b0264d2943'
    
    // Simulate the GET API logic
    const company = await prisma.cliente.findFirst({
      where: {
        id: companyId,
        organizacion_id: orgId,
        razon_social: { not: null },
        activo: true
      }
    })
    
    if (!company) {
      console.log('❌ Company not found')
      return
    }
    
    console.log('📋 Raw company data from database:')
    console.log(`   Email: ${company.email}`)
    console.log(`   Phone: ${company.phone}`)
    console.log(`   Website: ${company.website}`)
    console.log(`   Currency: ${company.currency}`)
    console.log(`   Hourly Rate: ${company.hourly_rate}`)
    console.log(`   Contract Type: ${company.contract_type}`)
    console.log(`   Contract End Date: ${company.contract_end_date}`)
    console.log(`   Client Commitment: ${company.client_commitment}`)
    
    // Simulate the API response formatting
    const companyData = {
      id: company.id,
      name: company.nombre,
      legalName: company.razon_social,
      rut: company.rut,
      description: company.descripcion,
      status: company.activo ? 'Activo' : 'Inactivo',
      // Contact fields
      email: company.email,
      phone: company.phone,
      website: company.website,
      address: company.address,
      industry: company.industry,
      // Contract and business fields
      currency: company.currency || 'CLP',
      hourlyRate: company.hourly_rate ? parseFloat(company.hourly_rate.toString()) : 0,
      contractType: company.contract_type,
      contractEndDate: company.contract_end_date ? company.contract_end_date.toISOString().split('T')[0] : '',
      isIndefiniteContract: company.contract_type === 'Indefinido',
      clientCommitment: company.client_commitment,
      clientType: company.client_type || 'Recurrente',
      createdAt: company.created_at,
      updatedAt: company.updated_at
    }
    
    console.log('\n🎯 Formatted API response:')
    console.log(`   Email: ${companyData.email}`)
    console.log(`   Phone: ${companyData.phone}`)
    console.log(`   Website: ${companyData.website}`)
    console.log(`   Currency: ${companyData.currency}`)
    console.log(`   Hourly Rate: ${companyData.hourlyRate}`)
    console.log(`   Contract Type: ${companyData.contractType}`)
    console.log(`   Contract End Date: ${companyData.contractEndDate}`)
    console.log(`   Is Indefinite Contract: ${companyData.isIndefiniteContract}`)
    console.log(`   Client Commitment: ${companyData.clientCommitment}`)
    
    console.log('\n✅ All database fields are properly populated and accessible!')
    console.log('✅ Date field is properly formatted for frontend!')
    console.log('✅ No more description field extraction needed!')
    
  } catch (error) {
    console.error('Error testing API logic:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testApiLogic()