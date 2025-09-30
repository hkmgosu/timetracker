/**
 * Migration Script: Contacts from MongoDB to PostgreSQL
 * 
 * This script migrates CLIENT type users from MongoDB to the PostgreSQL contactos table,
 * along with their enterprise relationships to the contacto_empresas pivot table.
 * 
 * Features:
 * - Migrates MongoDB CLIENT users to PostgreSQL contactos
 * - Handles pivot-enterprise-contact relationships to contacto_empresas
 * - Prevents duplicates by checking existing emails
 * - Provides detailed logging and progress tracking
 * - Supports dry-run mode for safe testing
 * - Error handling with detailed statistics
 * 
 * Usage:
 *   node scripts/migrate-contacts-from-mongo.ts          # Run migration
 *   node scripts/migrate-contacts-from-mongo.ts --dry-run # Test without changes
 * 
 * Author: Claude Code Migration Assistant
 * Date: 2025-09-11
 */

import { PrismaClient } from '@prisma/client'
import { MongoClient } from 'mongodb'

// Connection URLs - using the same pattern as other scripts in the project
const MONGO_URL = 'mongodb://localhost:27017/timetracker_legacy'
const POSTGRES_QA_URL = 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa'

// Check if running in dry-run mode
const DRY_RUN = process.argv.includes('--dry-run')

// Interface for MongoDB CLIENT user
interface MongoClientUser {
  _id: string
  first_name: string
  last_name: string
  email: string
  type: string
  role: string
  enterprise?: string | null
  user_name?: string
  phone?: string
  photo_url?: any
  is_active: boolean
  is_deleted: boolean
  createdAt: Date
  updatedAt: Date
}

// Interface for MongoDB pivot table
interface MongoPivotEnterpriseContact {
  _id: string
  enterprise: string
  contact: string
  type_contact: string
  is_deleted: boolean
  createdAt: Date
  updatedAt: Date
}

// Interface for MongoDB enterprise
interface MongoEnterprise {
  _id: string
  name: string
  dni?: string
  social_reason?: string
  slug: string
  is_active: boolean
  is_deleted: boolean
  org: string
}

interface MigrationStats {
  contactsProcessed: number
  contactsCreated: number
  contactsSkipped: number
  contactsErrors: number
  pivotRelationsProcessed: number
  pivotRelationsCreated: number
  pivotRelationsSkipped: number
  pivotRelationsErrors: number
}

async function migrateContactsFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  const prisma = new PrismaClient({
    datasources: {
      db: { url: POSTGRES_QA_URL }
    }
  })

  const stats: MigrationStats = {
    contactsProcessed: 0,
    contactsCreated: 0,
    contactsSkipped: 0,
    contactsErrors: 0,
    pivotRelationsProcessed: 0,
    pivotRelationsCreated: 0,
    pivotRelationsSkipped: 0,
    pivotRelationsErrors: 0
  }

  try {
    console.log('🔗 Connecting to MongoDB and PostgreSQL...')
    if (DRY_RUN) {
      console.log('🚨 RUNNING IN DRY-RUN MODE - No changes will be made')
    }
    await mongoClient.connect()
    
    const db = mongoClient.db('timetracker_legacy')
    const usersCollection = db.collection('users')
    const pivotCollection = db.collection('pivot-enterprise-contact')
    const enterprisesCollection = db.collection('enterprises')

    // Get the organization ID from PostgreSQL (assuming there's only one for now)
    const organization = await prisma.organizacion.findFirst({
      where: { activo: true }
    })

    if (!organization) {
      throw new Error('No active organization found in PostgreSQL')
    }

    console.log(`📊 Using organization: ${organization.nombre} (${organization.id})`)

    // Get all CLIENT users from MongoDB (active and not deleted)
    const mongoClientUsers = await usersCollection.find({ 
      type: 'CLIENT',
      is_deleted: false,
      is_active: true
    }).toArray() as unknown as MongoClientUser[]

    console.log(`📊 Found ${mongoClientUsers.length} CLIENT users in MongoDB`)

    // Get existing contacts from PostgreSQL to avoid duplicates
    const existingContacts = await prisma.contacto.findMany({
      where: { activo: true },
      select: { email: true, id: true }
    })

    const existingEmailsMap = new Map(existingContacts.map(c => [c.email, c.id]))
    console.log(`📊 Found ${existingContacts.length} existing contacts in PostgreSQL`)

    console.log('\n=== MIGRATING CONTACTS ===\n')

    // Migrate CLIENT users to contactos table
    for (const mongoUser of mongoClientUsers) {
      stats.contactsProcessed++
      
      try {
        // Skip if email already exists
        if (mongoUser.email && existingEmailsMap.has(mongoUser.email)) {
          console.log(`⏭️  SKIPPED: Contact with email ${mongoUser.email} already exists`)
          stats.contactsSkipped++
          continue
        }

        // Create contact in PostgreSQL
        let newContact;
        if (!DRY_RUN) {
          newContact = await prisma.contacto.create({
            data: {
              nombre: mongoUser.first_name || 'N/A',
              apellido: mongoUser.last_name || 'N/A',
              email: mongoUser.email || null,
              telefono: mongoUser.phone || null,
              cargo: null, // We don't have this info in MongoDB user
              tipo_contacto: 'Cliente', // Default type for CLIENT users
              organizacion_id: organization.id,
              activo: true
            }
          })
        } else {
          newContact = { id: 'dry-run-contact-id', email: mongoUser.email }
        }

        // Add to existing emails map for future pivot relations
        if (mongoUser.email) {
          existingEmailsMap.set(mongoUser.email, newContact.id)
        }

        console.log(`✅ CREATED: ${mongoUser.first_name} ${mongoUser.last_name} (${mongoUser.email})`)
        stats.contactsCreated++

      } catch (error) {
        console.error(`❌ ERROR creating contact for ${mongoUser.email}:`, error)
        stats.contactsErrors++
      }

      // Show progress every 10 contacts
      if (stats.contactsProcessed % 10 === 0) {
        console.log(`📈 Progress: ${stats.contactsProcessed}/${mongoClientUsers.length} contacts processed`)
      }
    }

    console.log('\n=== MIGRATING PIVOT RELATIONS ===\n')

    // Get all pivot relations from MongoDB
    const pivotRelations = await pivotCollection.find({
      is_deleted: false
    }).toArray() as unknown as MongoPivotEnterpriseContact[]

    console.log(`📊 Found ${pivotRelations.length} pivot relations in MongoDB`)

    // Get all enterprises to create a mapping
    const mongoEnterprises = await enterprisesCollection.find({
      is_deleted: false,
      is_active: true
    }).toArray() as unknown as MongoEnterprise[]

    const enterpriseIdMap = new Map(mongoEnterprises.map(e => [e._id.toString(), e]))
    console.log(`📊 Found ${mongoEnterprises.length} enterprises in MongoDB`)

    // Get existing clients from PostgreSQL to map enterprise relations
    const existingClients = await prisma.cliente.findMany({
      where: { activo: true },
      select: { id: true, nombre: true, slug: true }
    })
    
    // Create a mapping from enterprise name/slug to client ID
    const clientMap = new Map(existingClients.map(c => [c.slug.toLowerCase(), c.id]))
    const clientNameMap = new Map(existingClients.map(c => [c.nombre.toLowerCase(), c.id]))

    // Get existing pivot relations to avoid duplicates
    const existingPivotRelations = await prisma.contactoEmpresa.findMany({
      where: { activo: true },
      select: { contacto_id: true, cliente_id: true }
    })

    const existingPivotKeys = new Set(
      existingPivotRelations.map(r => `${r.contacto_id}-${r.cliente_id}`)
    )

    console.log(`📊 Found ${existingPivotRelations.length} existing pivot relations in PostgreSQL`)

    // Migrate pivot relations
    for (const pivotRelation of pivotRelations) {
      stats.pivotRelationsProcessed++

      try {
        // Find the contact by MongoDB ID (we need to get the contact that corresponds to this MongoDB contact ID)
        const mongoContactUser = mongoClientUsers.find(u => u._id.toString() === pivotRelation.contact.toString())
        
        if (!mongoContactUser || !mongoContactUser.email) {
          console.log(`⚠️  SKIPPED: Cannot find contact user for pivot relation ${pivotRelation._id}`)
          stats.pivotRelationsSkipped++
          continue
        }

        const postgresContactId = existingEmailsMap.get(mongoContactUser.email)
        if (!postgresContactId) {
          console.log(`⚠️  SKIPPED: Contact not found in PostgreSQL for email ${mongoContactUser.email}`)
          stats.pivotRelationsSkipped++
          continue
        }

        // Find the enterprise
        const mongoEnterprise = enterpriseIdMap.get(pivotRelation.enterprise.toString())
        if (!mongoEnterprise) {
          console.log(`⚠️  SKIPPED: Enterprise not found for pivot relation ${pivotRelation._id}`)
          stats.pivotRelationsSkipped++
          continue
        }

        // Find corresponding client in PostgreSQL
        let postgresClientId = clientMap.get(mongoEnterprise.slug.toLowerCase())
        if (!postgresClientId) {
          postgresClientId = clientNameMap.get(mongoEnterprise.name.toLowerCase())
        }

        if (!postgresClientId) {
          console.log(`⚠️  SKIPPED: Client not found in PostgreSQL for enterprise ${mongoEnterprise.name}`)
          stats.pivotRelationsSkipped++
          continue
        }

        // Check if relation already exists
        const pivotKey = `${postgresContactId}-${postgresClientId}`
        if (existingPivotKeys.has(pivotKey)) {
          console.log(`⏭️  SKIPPED: Pivot relation already exists for contact-client: ${pivotKey}`)
          stats.pivotRelationsSkipped++
          continue
        }

        // Create pivot relation
        if (!DRY_RUN) {
          await prisma.contactoEmpresa.create({
            data: {
              contacto_id: postgresContactId,
              cliente_id: postgresClientId,
              cargo_en_empresa: pivotRelation.type_contact || null,
              activo: true
            }
          })
        }

        existingPivotKeys.add(pivotKey)
        
        console.log(`✅ CREATED pivot: ${mongoContactUser.email} <-> ${mongoEnterprise.name} (${pivotRelation.type_contact})`)
        stats.pivotRelationsCreated++

      } catch (error) {
        console.error(`❌ ERROR creating pivot relation ${pivotRelation._id}:`, error)
        stats.pivotRelationsErrors++
      }

      // Show progress every 10 relations
      if (stats.pivotRelationsProcessed % 10 === 0) {
        console.log(`📈 Progress: ${stats.pivotRelationsProcessed}/${pivotRelations.length} pivot relations processed`)
      }
    }

    console.log('\n=== MIGRATION SUMMARY ===\n')
    console.log(`📊 CONTACTS:`)
    console.log(`   - Processed: ${stats.contactsProcessed}`)
    console.log(`   - Created: ${stats.contactsCreated}`)
    console.log(`   - Skipped: ${stats.contactsSkipped}`)
    console.log(`   - Errors: ${stats.contactsErrors}`)
    
    console.log(`\n📊 PIVOT RELATIONS:`)
    console.log(`   - Processed: ${stats.pivotRelationsProcessed}`)
    console.log(`   - Created: ${stats.pivotRelationsCreated}`)
    console.log(`   - Skipped: ${stats.pivotRelationsSkipped}`)
    console.log(`   - Errors: ${stats.pivotRelationsErrors}`)

    const totalErrors = stats.contactsErrors + stats.pivotRelationsErrors
    const totalCreated = stats.contactsCreated + stats.pivotRelationsCreated
    
    if (DRY_RUN) {
      console.log(`\n🧪 DRY-RUN COMPLETED - No changes were made to the database.`)
      if (totalCreated > 0) {
        console.log(`   In a real run, ${totalCreated} records would be created.`)
      }
    } else if (totalErrors === 0) {
      console.log(`\n🎉 Migration completed successfully with no errors!`)
      console.log(`   Total records created: ${totalCreated}`)
    } else {
      console.log(`\n⚠️  Migration completed with ${totalErrors} errors. Please review the logs above.`)
      console.log(`   Total records created: ${totalCreated}`)
    }

  } catch (error) {
    console.error('💥 Fatal error during migration:', error)
    throw error
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

// Execute migration
migrateContactsFromMongo()
  .then(() => {
    console.log('\n🚀 Migration process completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Migration failed:', error)
    process.exit(1)
  })