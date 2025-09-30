#!/usr/bin/env node

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testCreateCompanyWithContacts() {
  try {
    console.log('🧪 Probando creación de empresa con contactos...\n')

    // Obtener la organización
    const organization = await prisma.organizacion.findFirst({
      where: { slug: 'gux', activo: true }
    })

    if (!organization) {
      throw new Error('No se encontró la organización GUX')
    }

    console.log(`📊 Usando organización: ${organization.nombre}\n`)

    // Crear empresa de prueba
    const testCompany = await prisma.cliente.create({
      data: {
        nombre: 'Empresa Test con Contactos',
        slug: 'empresa-test-contactos',
        razon_social: 'Empresa Test S.A.',
        rut: '77123456-7',
        descripcion: 'Empresa de prueba para verificar contactos',
        organizacion_id: organization.id,
        activo: true
      }
    })

    console.log(`✅ Empresa creada: ${testCompany.nombre} (${testCompany.id})\n`)

    // Crear contactos para la empresa
    const contacts = [
      {
        nombre: 'Pedro',
        apellido: 'González',
        cargo: 'Gerente General',
        email: 'pedro.gonzalez@empresatest.cl',
        telefono: '+56912345678'
      },
      {
        nombre: 'Carmen',
        apellido: 'Silva',
        cargo: 'Jefa de Proyectos',
        email: 'carmen.silva@empresatest.cl',
        telefono: '+56987654321'
      },
      {
        nombre: 'Luis',
        apellido: 'Morales',
        cargo: 'Coordinador Técnico',
        email: 'luis.morales@empresatest.cl',
        telefono: null
      }
    ]

    console.log('📋 Creando contactos para la empresa:')
    
    for (const contactData of contacts) {
      // Crear contacto
      const contact = await prisma.contacto.create({
        data: {
          ...contactData,
          organizacion_id: organization.id,
          activo: true
        }
      })

      // Crear relación con la empresa
      await prisma.contactoEmpresa.create({
        data: {
          contacto_id: contact.id,
          cliente_id: testCompany.id,
          cargo_en_empresa: contactData.cargo,
          activo: true
        }
      })

      console.log(`   ✅ ${contact.nombre} ${contact.apellido} - ${contactData.cargo}`)
    }

    // Verificar que los contactos estén correctamente asociados
    console.log('\n🔍 Verificando contactos de la empresa:')
    
    const companyWithContacts = await prisma.cliente.findUnique({
      where: { id: testCompany.id },
      include: {
        contacto_empresas: {
          where: { activo: true },
          include: {
            contacto: true
          }
        }
      }
    })

    if (companyWithContacts?.contacto_empresas) {
      console.log(`\n📊 La empresa "${companyWithContacts.nombre}" tiene ${companyWithContacts.contacto_empresas.length} contactos:`)
      
      companyWithContacts.contacto_empresas.forEach(ce => {
        console.log(`   - ${ce.contacto.nombre} ${ce.contacto.apellido}`)
        console.log(`     Cargo: ${ce.cargo_en_empresa || ce.contacto.cargo || 'No especificado'}`)
        console.log(`     Email: ${ce.contacto.email || 'No especificado'}`)
        console.log(`     Teléfono: ${ce.contacto.telefono || 'No especificado'}`)
      })
    }

    console.log('\n✨ Prueba completada exitosamente!')
    console.log('📌 Los contactos están correctamente guardados en:')
    console.log('   - Tabla "contactos": datos de las personas')
    console.log('   - Tabla "contacto_empresas": relación con la empresa')

  } catch (error) {
    console.error('💥 Error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Ejecutar
testCreateCompanyWithContacts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('💥 Script falló:', error)
    process.exit(1)
  })