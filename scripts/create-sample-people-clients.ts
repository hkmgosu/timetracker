#!/usr/bin/env node

/**
 * Script para crear clientes tipo PERSONA de ejemplo
 * Estos son individuos que pueden ser freelancers o personas que trabajan en empresas
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createSamplePeopleClients() {
  try {
    console.log('🚀 Creando clientes tipo persona de ejemplo...')

    // Obtener la organización
    const organization = await prisma.organizacion.findFirst({
      where: { activo: true }
    })

    if (!organization) {
      throw new Error('No se encontró una organización activa')
    }

    const peopleClients = [
      {
        nombre: 'Juan Pérez',
        slug: 'juan-perez',
        descripcion: 'Gerente de Tecnología en Empresa ABC. Especialista en transformación digital.',
        activo: true,
        organizacion_id: organization.id
      },
      {
        nombre: 'María López',
        slug: 'maria-lopez',
        descripcion: 'Directora de Proyectos en Empresa ABC. 10 años de experiencia en gestión de proyectos TI.',
        activo: true,
        organizacion_id: organization.id
      },
      {
        nombre: 'Carlos Rodríguez',
        slug: 'carlos-rodriguez',
        descripcion: 'Consultor Independiente especializado en estrategia digital y procesos.',
        activo: true,
        organizacion_id: organization.id
      },
      {
        nombre: 'Ana Martínez',
        slug: 'ana-martinez',
        descripcion: 'Gerente de Operaciones en Corporación XYZ. MBA y certificación PMP.',
        activo: true,
        organizacion_id: organization.id
      },
      {
        nombre: 'Roberto Gómez',
        slug: 'roberto-gomez',
        descripcion: 'CFO en Corporación XYZ. Experto en finanzas corporativas.',
        activo: false,
        organizacion_id: organization.id
      },
      {
        nombre: 'Laura Sánchez',
        slug: 'laura-sanchez',
        descripcion: 'Freelancer especializada en diseño UX/UI y desarrollo frontend.',
        activo: true,
        organizacion_id: organization.id
      }
    ]

    let created = 0
    let skipped = 0

    for (const person of peopleClients) {
      try {
        // Verificar si ya existe
        const existing = await prisma.cliente.findFirst({
          where: {
            OR: [
              { slug: person.slug },
              { nombre: person.nombre }
            ],
            organizacion_id: organization.id
          }
        })

        if (existing) {
          console.log(`⏭️  Saltando ${person.nombre} - ya existe`)
          skipped++
          continue
        }

        const newPerson = await prisma.cliente.create({
          data: person
        })

        console.log(`✅ Creado: ${newPerson.nombre}`)
        created++

      } catch (error) {
        console.error(`❌ Error creando ${person.nombre}:`, error)
      }
    }

    console.log(`\n📊 Resumen:`)
    console.log(`   - Creados: ${created}`)
    console.log(`   - Saltados: ${skipped}`)
    console.log(`   - Total procesados: ${peopleClients.length}`)

  } catch (error) {
    console.error('💥 Error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Ejecutar
createSamplePeopleClients()
  .then(() => {
    console.log('✨ Script completado exitosamente')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Script falló:', error)
    process.exit(1)
  })