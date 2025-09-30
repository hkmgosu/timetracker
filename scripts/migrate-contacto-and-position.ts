#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function migrateContactoAndPosition() {
  console.log('🔄 Starting comprehensive migration...\n')

  try {
    // PART 1: Migrate ContactoEmpresa relationships to Cliente.empresa_id
    console.log('📋 PART 1: Migrating ContactoEmpresa to Cliente.empresa_id\n')
    
    const contactoEmpresas = await prisma.contactoEmpresa.findMany({
      include: {
        contacto: true,
        cliente: true
      }
    })

    console.log(`📊 Found ${contactoEmpresas.length} ContactoEmpresa relationships to migrate\n`)

    let migrated = 0
    let created = 0

    for (const ce of contactoEmpresas) {
      // Find the persona (Cliente) that corresponds to this Contacto
      const persona = await prisma.cliente.findFirst({
        where: {
          nombre: `${ce.contacto.nombre} ${ce.contacto.apellido}`.trim(),
          email: ce.contacto.email,
          razon_social: null // Must be a person, not a company
        }
      })

      if (persona) {
        // Update the persona with the empresa_id
        await prisma.cliente.update({
          where: { id: persona.id },
          data: { empresa_id: ce.cliente_id }
        })
        
        console.log(`✅ Migrated: ${persona.nombre} -> ${ce.cliente.nombre}`)
        migrated++
      } else {
        // Try to find by email only
        const personaByEmail = await prisma.cliente.findFirst({
          where: {
            email: ce.contacto.email,
            razon_social: null
          }
        })
        
        if (personaByEmail) {
          await prisma.cliente.update({
            where: { id: personaByEmail.id },
            data: { empresa_id: ce.cliente_id }
          })
          
          console.log(`✅ Migrated by email: ${personaByEmail.nombre} -> ${ce.cliente.nombre}`)
          migrated++
        } else {
          console.log(`   Creating new persona from contacto: ${ce.contacto.nombre} ${ce.contacto.apellido}`)
          
          // Generate unique slug
          let baseSlug = `${ce.contacto.nombre}-${ce.contacto.apellido}`.toLowerCase().replace(/\s+/g, '-')
          let slug = baseSlug
          let counter = 1
          
          while (true) {
            const existing = await prisma.cliente.findUnique({
              where: { slug }
            })
            if (!existing) break
            slug = `${baseSlug}-${counter}`
            counter++
          }
          
          // Create a new persona from the Contacto data
          const newPersona = await prisma.cliente.create({
            data: {
              nombre: `${ce.contacto.nombre} ${ce.contacto.apellido}`.trim(),
              slug,
              email: ce.contacto.email,
              phone: ce.contacto.telefono,
              industry: ce.contacto.cargo || ce.cargo_en_empresa, // Using industry field for cargo/position
              client_type: 'Recurrente',
              empresa_id: ce.cliente_id,
              organizacion_id: ce.contacto.organizacion_id,
              activo: ce.contacto.activo
            }
          })
          
          console.log(`✅ Created and linked: ${newPersona.nombre} -> ${ce.cliente.nombre}`)
          created++
        }
      }
    }

    console.log(`\n📊 ContactoEmpresa Migration Summary:`)
    console.log(`   - Migrated existing: ${migrated} relationships`)
    console.log(`   - Created new personas: ${created} records`)

    // PART 2: Migrate Usuario.posicion to Cliente.industry (for personas)
    console.log('\n📋 PART 2: Migrating Usuario.posicion to Cliente personas\n')

    const usuarios = await prisma.usuario.findMany({
      where: {
        posicion: { not: null }
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        posicion: true
      }
    })

    console.log(`📊 Found ${usuarios.length} usuarios with posicion to migrate\n`)

    let cargoUpdated = 0

    for (const usuario of usuarios) {
      // Find the corresponding Cliente persona by email
      const clientePersona = await prisma.cliente.findFirst({
        where: {
          email: usuario.email,
          razon_social: null // Must be a persona
        }
      })

      if (clientePersona) {
        // Update the industry field with the posicion
        await prisma.cliente.update({
          where: { id: clientePersona.id },
          data: { 
            industry: usuario.posicion // Using industry field to store position/cargo
          }
        })
        
        console.log(`✅ Updated posicion: ${clientePersona.nombre} -> ${usuario.posicion}`)
        cargoUpdated++
      } else {
        console.log(`⚠️  No Cliente persona found for usuario: ${usuario.nombre} (${usuario.email})`)
      }
    }

    console.log(`\n📊 Usuario Posicion Migration Summary:`)
    console.log(`   - Updated posicion for: ${cargoUpdated} personas`)

    // Final state check
    const clientesWithEmpresa = await prisma.cliente.count({
      where: {
        empresa_id: { not: null }
      }
    })
    
    const clientesWithCargo = await prisma.cliente.count({
      where: {
        industry: { not: null },
        razon_social: null // Only personas
      }
    })
    
    console.log(`\n📊 Final State:`)
    console.log(`   - Personas with empresa_id: ${clientesWithEmpresa} records`)
    console.log(`   - Personas with cargo (industry): ${clientesWithCargo} records`)
    
    console.log('\n✅ Migration complete!')
    console.log('\n📝 Next steps:')
    console.log('1. Verify the migrated data is correct')
    console.log('2. Test persona forms to ensure cargo/position displays correctly')
    console.log('3. Remove ContactoEmpresa and Contacto models from schema.prisma')
    console.log('4. Run: npx prisma migrate dev --name remove-contact-tables')

  } catch (error) {
    console.error('❌ Error during migration:', error)
  } finally {
    await prisma.$disconnect()
  }
}

migrateContactoAndPosition()