#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createTestData() {
  try {
    console.log('🚀 Creating test data for client companies and personas...')
    
    // Buscar la organización de prueba
    const organization = await prisma.organizacion.findFirst({
      where: { nombre: 'GUX' }
    })
    
    if (!organization) {
      console.error('❌ No organization found with name "GUX"')
      return
    }
    
    console.log(`✅ Found organization: ${organization.nombre} (ID: ${organization.id})`)

    // 1. Crear empresa de prueba
    const company = await prisma.cliente.upsert({
      where: { 
        slug: 'empresa-de-prueba-tech-sa'
      },
      update: {},
      create: {
        nombre: 'Empresa de Prueba Tech S.A.',
        slug: 'empresa-de-prueba-tech-sa',
        razon_social: 'Empresa de Prueba Tech Sociedad Anónima',
        rut: '12345678-9',
        descripcion: 'Empresa tecnológica dedicada al desarrollo de software. Industria: Tecnología. Website: https://empresaprueba.com. Email: contacto@empresaprueba.com. Teléfono: +56912345678. Dirección: Av. Providencia 123, Santiago.',
        organizacion_id: organization.id,
        activo: true
      }
    })
    
    console.log(`✅ Created/updated company: ${company.nombre} (ID: ${company.id})`)

    // 2. Crear persona independiente (sin empresa)
    const independentPerson = await prisma.cliente.upsert({
      where: {
        id: 'test-person-independent-001'
      },
      update: {},
      create: {
        id: 'test-person-independent-001',
        nombre: 'Juan Carlos Independiente',
        slug: 'juan-carlos-independiente',
        razon_social: null, // Es persona, no empresa
        descripcion: 'Freelancer especializado en diseño UX/UI. Cargo: Diseñador Senior. Email: juan.independiente@gmail.com. Teléfono: +56987654321.',
        organizacion_id: organization.id,
        activo: true
      }
    })
    
    console.log(`✅ Created/updated independent person: ${independentPerson.nombre} (ID: ${independentPerson.id})`)

    // 3. Crear persona asociada a la empresa
    const associatedPerson = await prisma.cliente.upsert({
      where: {
        id: 'test-person-associated-001'
      },
      update: {},
      create: {
        id: 'test-person-associated-001',
        nombre: 'María González Asociada',
        slug: 'maria-gonzalez-asociada',
        razon_social: null, // Es persona, no empresa
        descripcion: `Desarrolladora Full Stack con 5 años de experiencia. Cargo: Desarrolladora Senior. Email: maria.gonzalez@empresaprueba.com. Teléfono: +56912345679. Asociado a empresa: ${company.nombre}`,
        organizacion_id: organization.id,
        activo: true
      }
    })
    
    console.log(`✅ Created/updated associated person: ${associatedPerson.nombre} (ID: ${associatedPerson.id})`)

    // 4. Crear otra persona asociada a la empresa
    const associatedPerson2 = await prisma.cliente.upsert({
      where: {
        id: 'test-person-associated-002'
      },
      update: {},
      create: {
        id: 'test-person-associated-002',
        nombre: 'Pedro Martínez Asociado',
        slug: 'pedro-martinez-asociado',
        razon_social: null, // Es persona, no empresa
        descripcion: `Project Manager con experiencia en metodologías ágiles. Cargo: Project Manager. Email: pedro.martinez@empresaprueba.com. Teléfono: +56912345680. Asociado a empresa: ${company.nombre}`,
        organizacion_id: organization.id,
        activo: true
      }
    })
    
    console.log(`✅ Created/updated associated person 2: ${associatedPerson2.nombre} (ID: ${associatedPerson2.id})`)

    // Verificar los datos creados
    console.log('\n📊 Verification:')
    
    const companies = await prisma.cliente.count({
      where: {
        organizacion_id: organization.id,
        razon_social: { not: null },
        activo: true
      }
    })
    
    const independentPersons = await prisma.cliente.count({
      where: {
        organizacion_id: organization.id,
        razon_social: null,
        activo: true,
        OR: [
          { descripcion: null },
          { descripcion: { not: { contains: 'Asociado a empresa:' } } }
        ]
      }
    })
    
    const associatedPersons = await prisma.cliente.count({
      where: {
        organizacion_id: organization.id,
        razon_social: null,
        activo: true,
        descripcion: { contains: 'Asociado a empresa:' }
      }
    })
    
    console.log(`Companies: ${companies}`)
    console.log(`Independent persons: ${independentPersons}`)
    console.log(`Associated persons: ${associatedPersons}`)
    
    console.log('\n🎉 Test data created successfully!')
    console.log('\nNow you can:')
    console.log('1. Go to http://localhost:3000/clients')
    console.log('2. Click "Ver" on "Empresa de Prueba Tech S.A."')
    console.log('3. Check that María González and Pedro Martínez appear in the contacts section')
    console.log('4. Click "Editar" and verify that Juan Carlos appears in the dropdown (independent person)')

  } catch (error) {
    console.error('❌ Error creating test data:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createTestData()