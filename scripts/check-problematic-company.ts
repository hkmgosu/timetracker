import { prisma } from '../lib/prisma'

async function checkProblematicCompany() {
  try {
    console.log('🔍 Checking the company that failed to update...\n')
    
    const companyId = '3088db91-bee9-48b4-9484-06cc700f1fa4'
    const orgId = '20da34d4-8698-43ff-802a-55b0264d2943'
    
    // Get the specific company that's causing issues
    const company = await prisma.cliente.findFirst({
      where: {
        id: companyId,
        organizacion_id: orgId,
        razon_social: { not: null }
      }
    })
    
    if (!company) {
      console.log('❌ Company not found')
      return
    }
    
    console.log('📋 Company data:')
    console.log(`   Name: ${company.nombre}`)
    console.log(`   Description: ${company.descripcion}`)
    console.log(`   Email (DB field): ${company.email || 'NULL'}`)
    console.log(`   Phone (DB field): ${company.phone || 'NULL'}`)
    console.log(`   Website (DB field): ${company.website || 'NULL'}`)
    console.log(`   Contract Type (DB field): ${company.contract_type || 'NULL'}`)
    console.log(`   Contract End Date (DB field): ${company.contract_end_date || 'NULL'}`)
    console.log(`   Hourly Rate (DB field): ${company.hourly_rate || 'NULL'}`)
    
    // Check if email is being extracted from description
    if (!company.email && company.descripcion) {
      console.log('\n⚠️  Email is NULL in database but description contains:')
      console.log(`   "${company.descripcion}"`)
      
      // Test extraction pattern
      const emailRegex = /Email: (.*?)(?:\. (?:[A-Z]|Contrato)|$)/
      const emailMatch = company.descripcion.match(emailRegex)
      if (emailMatch) {
        console.log(`   ⚠️  Extracted email would be: "${emailMatch[1]}"`)
        console.log('   This is why you see concatenated data!')
      }
    }
    
  } catch (error) {
    console.error('Error checking company:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkProblematicCompany()