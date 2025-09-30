#!/usr/bin/env node

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkAndCreateCompanies() {
  try {
    console.log('🔍 Verificando empresas en la base de datos...')

    // Obtener la organización
    const organization = await prisma.organizacion.findFirst({
      where: { activo: true }
    })

    if (!organization) {
      throw new Error('No se encontró una organización activa')
    }

    console.log(`📊 Usando organización: ${organization.nombre} (${organization.id})`)

    // Contar clientes tipo empresa
    const companiesCount = await prisma.cliente.count({
      where: {
        organizacion_id: organization.id,
        OR: [
          { razon_social: { not: null } },
          { rut: { not: null } },
        ]
      }
    })

    console.log(`📊 Empresas encontradas: ${companiesCount}`)

    if (companiesCount === 0) {
      console.log('⚠️  No se encontraron empresas. Creando empresas de ejemplo...')

      const sampleCompanies = [
        {
          nombre: 'ByG',
          slug: 'byg',
          razon_social: 'BRUZZONE Y GONZALEZ ABOGADOS SPA',
          rut: '768274576',
          descripcion: 'Firma de abogados especializada en derecho corporativo',
          organizacion_id: organization.id,
          activo: true
        },
        {
          nombre: 'Sendero',
          slug: 'sendero',
          razon_social: 'Inmobiliaria Parques y Jardines S.A.',
          rut: '965160000',
          descripcion: 'Parque Cementerio',
          organizacion_id: organization.id,
          activo: true
        },
        {
          nombre: 'Logros',
          slug: 'logros',
          razon_social: 'Logros S.A.',
          rut: '764479696',
          descripcion: 'Consultora de recursos humanos',
          organizacion_id: organization.id,
          activo: true
        },
        {
          nombre: 'Wasabil',
          slug: 'wasabil',
          razon_social: 'Zamunda SpA',
          rut: '772985444',
          descripcion: 'Declara servicios digitales automatizados',
          organizacion_id: organization.id,
          activo: true
        },
        {
          nombre: 'Seidor',
          slug: 'seidor',
          razon_social: 'Seidor Chile S.A.',
          rut: '764495802',
          descripcion: 'Consultora tecnológica SAP',
          organizacion_id: organization.id,
          activo: true
        }
      ]

      let created = 0
      for (const company of sampleCompanies) {
        try {
          // Verificar si ya existe
          const existing = await prisma.cliente.findFirst({
            where: {
              OR: [
                { slug: company.slug },
                { rut: company.rut }
              ],
              organizacion_id: organization.id
            }
          })

          if (!existing) {
            await prisma.cliente.create({ data: company })
            console.log(`✅ Creada empresa: ${company.nombre}`)
            created++
          } else {
            console.log(`⏭️  Empresa ya existe: ${company.nombre}`)
          }
        } catch (error) {
          console.error(`❌ Error creando ${company.nombre}:`, error)
        }
      }

      console.log(`\n📊 Empresas creadas: ${created}`)
    }

    // Verificar clientes tipo persona
    const peopleCount = await prisma.cliente.count({
      where: {
        organizacion_id: organization.id,
        razon_social: null,
      }
    })

    console.log(`📊 Personas encontradas: ${peopleCount}`)

    // Listar todas las empresas
    const allCompanies = await prisma.cliente.findMany({
      where: {
        organizacion_id: organization.id,
        OR: [
          { razon_social: { not: null } },
          { rut: { not: null } },
        ]
      },
      select: {
        nombre: true,
        razon_social: true,
        rut: true,
        activo: true
      }
    })

    console.log('\n📋 Lista de empresas:')
    allCompanies.forEach(c => {
      console.log(`   - ${c.nombre} (${c.razon_social}) - RUT: ${c.rut} - ${c.activo ? 'Activo' : 'Inactivo'}`)
    })

  } catch (error) {
    console.error('💥 Error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Ejecutar
checkAndCreateCompanies()
  .then(() => {
    console.log('\n✨ Script completado')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Script falló:', error)
    process.exit(1)
  })