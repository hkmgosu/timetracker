import { prisma } from '../lib/prisma'

async function fixProblematicCompany() {
  try {
    console.log('🔧 Fixing the problematic company data...\n')
    
    const companyId = '3088db91-bee9-48b4-9484-06cc700f1fa4'
    const orgId = '20da34d4-8698-43ff-802a-55b0264d2943'
    
    // Parse the data from description to populate proper fields
    const description = `asd

Industria: Tecnología. Website: https://empresaprueba.com. Email: contacto@empresaprueba.com. Teléfono: +56912345678. Dirección: Av. Contrato hasta: 2025-10-11. Compromiso: asd. Tarifa: CLP 333/hr

Industria: Tecnología. Website: https://empresaprueba.com. Email: contacto@empresaprueba.com. Teléfono: +56912345678. Dirección: Av. Contrato: Indefinido. Tarifa: CLP 333/hr

Industria: Salud. Website: https://empresaprueba.com. Email: contacto@empresaprueba.com. Teléfono: +56912345678. Dirección: Av. Contrato hasta: 2025-10-11. Compromiso: asdasdsd. Tarifa: CLP 33/hr

Industria: Finanzas. Website: https://empresaprueba.com. Email: contacto@empresaprueba.com. Teléfono: +56912345678. Dirección: Av. Contrato: Indefinido`
    
    // Extract clean data from the first occurrence
    const emailMatch = description.match(/Email: ([^.]+)/)?.[1]?.trim()
    const phoneMatch = description.match(/Teléfono: ([^.]+)/)?.[1]?.trim()
    const websiteMatch = description.match(/Website: ([^.]+)/)?.[1]?.trim()
    const industryMatch = description.match(/Industria: ([^.]+)/)?.[1]?.trim()
    const addressMatch = description.match(/Dirección: ([^.]+?)(?:\s+Contrato|$)/)?.[1]?.trim()
    
    console.log('📋 Extracted clean data:')
    console.log(`   Email: ${emailMatch}`)
    console.log(`   Phone: ${phoneMatch}`)
    console.log(`   Website: ${websiteMatch}`)
    console.log(`   Industry: ${industryMatch}`)
    console.log(`   Address: ${addressMatch}`)
    
    // Update the company with clean data
    const updatedCompany = await prisma.cliente.update({
      where: { id: companyId },
      data: {
        email: emailMatch || null,
        phone: phoneMatch || null,
        website: websiteMatch || null,
        industry: industryMatch || null,
        address: addressMatch || null,
        currency: 'CLP',
        hourly_rate: 333,
        contract_type: 'Temporal',
        contract_end_date: new Date('2025-10-11'),
        client_commitment: 'Compromiso cliente ejemplo',
        descripcion: 'Empresa de prueba con datos migrados a campos estructurados',
        updated_at: new Date()
      }
    })
    
    console.log('\n✅ Company updated successfully!')
    console.log(`   Name: ${updatedCompany.nombre}`)
    console.log(`   Email: ${updatedCompany.email}`)
    console.log(`   Phone: ${updatedCompany.phone}`)
    console.log(`   Website: ${updatedCompany.website}`)
    console.log(`   New Description: ${updatedCompany.descripcion}`)
    
  } catch (error) {
    console.error('Error fixing company:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixProblematicCompany()