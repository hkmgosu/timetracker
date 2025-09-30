import { prisma } from '../lib/prisma'

async function checkCompanyData() {
  try {
    const client = await prisma.cliente.findFirst({
      where: { nombre: 'Academia Nacional de Bomberos' },
      select: { 
        id: true, 
        nombre: true, 
        descripcion: true, 
        email: true, 
        phone: true, 
        website: true, 
        address: true, 
        industry: true,
        razon_social: true,
        rut: true,
        currency: true,
        hourly_rate: true,
        contract_type: true,
        client_type: true
      }
    })
    
    console.log('🏢 Company data for form validation:')
    console.log(JSON.stringify(client, null, 2))
    
    if (client?.descripcion?.includes('migrada desde MongoDB')) {
      console.log('\n⚠️ Found auto-generated description from MongoDB migration')
    }
    
    // Check if all form fields would be populated
    const fieldStatus = {
      nombre: !!client?.nombre,
      razon_social: !!client?.razon_social,
      rut: !!client?.rut,
      email: !!client?.email,
      phone: !!client?.phone,
      website: !!client?.website,
      address: !!client?.address,
      industry: !!client?.industry,
      currency: !!client?.currency,
      hourly_rate: client?.hourly_rate !== null,
      contract_type: !!client?.contract_type,
      client_type: !!client?.client_type
    }
    
    console.log('\n📋 Form field population status:')
    Object.entries(fieldStatus).forEach(([field, hasValue]) => {
      console.log(`   ${hasValue ? '✅' : '❌'} ${field}: ${hasValue ? 'populated' : 'empty'}`)
    })
    
    const populatedFields = Object.values(fieldStatus).filter(Boolean).length
    const totalFields = Object.keys(fieldStatus).length
    console.log(`\n📊 Overall: ${populatedFields}/${totalFields} fields populated (${Math.round(populatedFields/totalFields*100)}%)`)
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCompanyData()