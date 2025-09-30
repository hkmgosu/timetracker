import { prisma } from '../lib/prisma'

async function debugCompanyData() {
  try {
    console.log('🔍 Debugging company data structure...')
    
    // Get a sample company
    const company = await prisma.cliente.findFirst({
      where: {
        organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
        razon_social: { not: null }, // Es empresa
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        razon_social: true,
        rut: true,
        descripcion: true,
        email: true,
        phone: true,
        website: true,
        address: true,
        currency: true,
        hourly_rate: true,
        contract_type: true,
        contract_end_date: true,
        client_commitment: true,
        client_type: true,
        industry: true,
        logo_url: true,
        activo: true,
        created_at: true,
        updated_at: true
      }
    })

    if (!company) {
      console.log('❌ No company found')
      return
    }

    console.log('✅ Raw database company data:')
    console.log(JSON.stringify(company, null, 2))

    // Transform to API format (like in the API)
    const apiFormattedCompany = {
      id: company.id,
      name: company.nombre,
      legalName: company.razon_social,
      rut: company.rut,
      description: company.descripcion,
      status: company.activo ? 'Activo' : 'Inactivo',
      // Campos de contacto
      email: company.email,
      phone: company.phone,
      website: company.website,
      address: company.address,
      industry: company.industry,
      // Campos de contrato y negocio
      currency: company.currency || 'CLP',
      hourlyRate: company.hourly_rate ? parseFloat(company.hourly_rate.toString()) : 0,
      contractType: company.contract_type,
      contractEndDate: company.contract_end_date ? company.contract_end_date.toISOString().split('T')[0] : '',
      isIndefiniteContract: company.contract_type === 'Indefinido',
      clientCommitment: company.client_commitment,
      clientType: company.client_type || 'Recurrente',
      logoUrl: company.logo_url,
      contacts: [], // Would be populated by separate query
      contactCount: 0,
      createdAt: company.created_at,
      updatedAt: company.updated_at
    }

    console.log('✅ API formatted company data:')
    console.log(JSON.stringify(apiFormattedCompany, null, 2))

    console.log('🔍 Available fields:', Object.keys(apiFormattedCompany))
    console.log('📊 Field analysis:')
    Object.entries(apiFormattedCompany).forEach(([key, value]) => {
      console.log(`  ${key}: ${typeof value} = ${value === null ? 'NULL' : value === undefined ? 'UNDEFINED' : value}`)
    })

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

debugCompanyData()