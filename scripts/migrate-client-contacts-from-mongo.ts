import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function migrateClientContactsFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Migrating client contacts and company relationships from MongoDB...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Step 1: Get all CLIENT type users (these are client contacts/personas)
    const clientUsers = await db.collection('users').find({ 
      type: 'CLIENT',
      is_deleted: { $ne: true }
    }).toArray()
    
    console.log(`📊 Found ${clientUsers.length} client contacts to migrate`)
    
    // Step 2: Get all enterprise-contact relationships
    const pivotRecords = await db.collection('pivot-enterprise-contact').find({
      is_deleted: { $ne: true }
    }).toArray()
    
    console.log(`📊 Found ${pivotRecords.length} company-contact relationships`)
    
    // Step 3: Get all enterprises for mapping
    const enterprises = await db.collection('enterprises').find({}).toArray()
    const enterpriseMap = new Map()
    enterprises.forEach(ent => {
      enterpriseMap.set(ent._id.toString(), ent)
    })
    
    console.log('\n🔄 Step 1: Migrating client contacts to PostgreSQL...')
    
    let contactsCreated = 0
    let contactsUpdated = 0
    
    for (const clientUser of clientUsers) {
      try {
        // Map client user to PostgreSQL persona structure
        const personData = {
          nombre: `${clientUser.first_name || ''} ${clientUser.last_name || ''}`.trim() || 'Contacto sin nombre',
          slug: (clientUser.user_name || clientUser.email || 'contacto')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, ''),
          razon_social: null, // Es persona, no empresa
          rut: clientUser.dni || null,
          descripcion: `Contacto cliente migrado desde MongoDB - ${clientUser.position || 'Sin cargo'}`,
          
          // Contact information using new database fields
          email: clientUser.email?.includes('-IsDeleted-') ? null : clientUser.email,
          phone: clientUser.phone || null,
          website: null,
          address: clientUser.address || null,
          
          // Store position in industry field for people (reusing field)
          industry: clientUser.position || 'Contacto',
          currency: clientUser.currency || 'CLP',
          hourly_rate: clientUser.value_hour || null,
          contract_type: null,
          contract_end_date: null,
          client_commitment: null,
          client_type: 'Contacto',
          
          // System fields
          organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
          activo: clientUser.is_active !== false && !clientUser.is_deleted,
          created_at: clientUser.createdAt || new Date(),
          updated_at: new Date()
        }
        
        // Check if contact already exists
        const existingContact = await prisma.cliente.findFirst({
          where: {
            OR: [
              { email: personData.email },
              { slug: personData.slug }
            ]
          }
        })
        
        if (existingContact) {
          // Update existing contact
          await prisma.cliente.update({
            where: { id: existingContact.id },
            data: {
              email: personData.email || existingContact.email,
              phone: personData.phone || existingContact.phone,
              industry: personData.industry || existingContact.industry,
              descripcion: personData.descripcion,
              activo: personData.activo,
              updated_at: new Date()
            }
          })
          console.log(`   ✅ Updated contact: ${personData.nombre}`)
          contactsUpdated++
        } else {
          // Create new contact
          await prisma.cliente.create({
            data: personData
          })
          console.log(`   ✅ Created contact: ${personData.nombre}`)
          contactsCreated++
        }
        
      } catch (error) {
        console.error(`   ❌ Error migrating contact ${clientUser.first_name} ${clientUser.last_name}:`, error)
      }
    }
    
    console.log(`\n🔄 Step 2: Creating company-contact relationships...`)
    
    let relationshipsCreated = 0
    let relationshipsSkipped = 0
    
    for (const pivotRecord of pivotRecords) {
      try {
        // Find the enterprise in our database by matching MongoDB ID
        const mongoEnterprise = enterpriseMap.get(pivotRecord.enterprise.toString())
        if (!mongoEnterprise) {
          console.log(`   ⚠️  Enterprise not found for relationship: ${pivotRecord.enterprise}`)
          relationshipsSkipped++
          continue
        }
        
        // Find the PostgreSQL company by name
        const pgCompany = await prisma.cliente.findFirst({
          where: {
            nombre: mongoEnterprise.name,
            razon_social: { not: null } // Es empresa
          }
        })
        
        if (!pgCompany) {
          console.log(`   ⚠️  PostgreSQL company not found: ${mongoEnterprise.name}`)
          relationshipsSkipped++
          continue
        }
        
        // Find the client contact by MongoDB ID
        const mongoContact = await db.collection('users').findOne({ 
          _id: pivotRecord.contact 
        })
        
        if (!mongoContact) {
          console.log(`   ⚠️  Contact not found: ${pivotRecord.contact}`)
          relationshipsSkipped++
          continue
        }
        
        // Find the PostgreSQL contact
        const pgContact = await prisma.cliente.findFirst({
          where: {
            OR: [
              { email: mongoContact.email },
              { nombre: `${mongoContact.first_name || ''} ${mongoContact.last_name || ''}`.trim() }
            ],
            razon_social: null // Es persona
          }
        })
        
        if (!pgContact) {
          console.log(`   ⚠️  PostgreSQL contact not found: ${mongoContact.first_name} ${mongoContact.last_name}`)
          relationshipsSkipped++
          continue
        }
        
        // Check if relationship already exists
        const existingRelation = await prisma.contactoEmpresa.findFirst({
          where: {
            contacto_id: pgContact.id,
            cliente_id: pgCompany.id
          }
        })
        
        if (!existingRelation) {
          // Create the relationship
          await prisma.contactoEmpresa.create({
            data: {
              contacto_id: pgContact.id,
              cliente_id: pgCompany.id,
              cargo_en_empresa: pivotRecord.type_contact || 'Contacto',
              activo: !pivotRecord.is_deleted,
              created_at: pivotRecord.createdAt || new Date(),
              updated_at: new Date()
            }
          })
          
          console.log(`   ✅ Created relationship: ${pgContact.nombre} → ${pgCompany.nombre} (${pivotRecord.type_contact})`)
          relationshipsCreated++
        } else {
          console.log(`   ⏭️  Relationship already exists: ${pgContact.nombre} → ${pgCompany.nombre}`)
          relationshipsSkipped++
        }
        
      } catch (error) {
        console.error(`   ❌ Error creating relationship:`, error)
        relationshipsSkipped++
      }
    }
    
    console.log(`\n🎯 Client contacts migration complete!`)
    console.log(`   👥 Contacts created: ${contactsCreated}`)
    console.log(`   👥 Contacts updated: ${contactsUpdated}`)
    console.log(`   🔗 Relationships created: ${relationshipsCreated}`)
    console.log(`   ⏭️  Relationships skipped: ${relationshipsSkipped}`)
    
  } catch (error) {
    console.error('❌ Error during client contacts migration:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

migrateClientContactsFromMongo()