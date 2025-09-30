import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function migrateEnterprisesFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Get enterprises collection
    const enterprises = await db.collection('enterprises').find({}).toArray()
    console.log(`📊 Found ${enterprises.length} enterprises in MongoDB`)
    
    if (enterprises.length === 0) {
      console.log('❌ No enterprises found to migrate')
      return
    }
    
    // Show first few to understand structure
    console.log('\n🔍 First 3 enterprise samples:')
    enterprises.slice(0, 3).forEach((enterprise, index) => {
      console.log(`\n   Enterprise ${index + 1}:`)
      console.log(`     Name: ${enterprise.name || 'N/A'}`)
      console.log(`     Social Reason: ${enterprise.social_reason || 'N/A'}`)
      console.log(`     DNI/RUT: ${enterprise.dni || 'N/A'}`)
      console.log(`     Description: ${enterprise.description || 'N/A'}`)
      console.log(`     Slug: ${enterprise.slug || 'N/A'}`)
      console.log(`     Active: ${enterprise.is_active}`)
      console.log(`     All keys:`, Object.keys(enterprise))
    })
    
    // Map and migrate enterprises
    console.log('\n🔄 Starting migration to PostgreSQL...')
    
    let migratedCount = 0
    let errorCount = 0
    
    for (const enterprise of enterprises) {
      try {
        // Map MongoDB enterprise fields to PostgreSQL client fields
        const clientData = {
          nombre: enterprise.name || 'Empresa sin nombre',
          slug: enterprise.slug || (enterprise.name || 'empresa')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, ''),
          razon_social: enterprise.social_reason || enterprise.name || null,
          rut: enterprise.dni || null,
          descripcion: enterprise.description || `Empresa migrada desde MongoDB - ${enterprise.name}`,
          
          // Contact information (will be NULL for now, can be filled later)
          email: null,
          phone: null,
          website: null,
          address: null,
          
          // Business information
          industry: 'Por definir', // We can update this later based on enterprise context
          currency: 'CLP',
          hourly_rate: null,
          contract_type: null,
          contract_end_date: null,
          client_commitment: null,
          client_type: 'Recurrente',
          logo_url: enterprise.logo && enterprise.logo.url ? enterprise.logo.url : null,
          
          // System fields
          organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943', // Default to QA org
          activo: enterprise.is_active !== false && !enterprise.is_deleted, // Active unless explicitly false or deleted
          created_at: enterprise.createdAt || new Date(),
          updated_at: new Date()
        }
        
        // Check if enterprise already exists (by name or slug)
        const existingClient = await prisma.cliente.findFirst({
          where: {
            OR: [
              { nombre: clientData.nombre },
              { slug: clientData.slug },
              { rut: clientData.rut }
            ]
          }
        })
        
        if (existingClient) {
          // Update existing client with enterprise data
          await prisma.cliente.update({
            where: { id: existingClient.id },
            data: {
              razon_social: clientData.razon_social || existingClient.razon_social,
              rut: clientData.rut || existingClient.rut,
              descripcion: clientData.descripcion,
              industry: clientData.industry || existingClient.industry,
              logo_url: (enterprise.logo && enterprise.logo.url ? enterprise.logo.url : null) || existingClient.logo_url,
              activo: clientData.activo,
              updated_at: new Date()
            }
          })
          console.log(`   ✅ Updated existing enterprise: ${clientData.nombre}`)
        } else {
          // Create new enterprise
          await prisma.cliente.create({
            data: clientData
          })
          console.log(`   ✅ Created new enterprise: ${clientData.nombre}`)
        }
        
        migratedCount++
        
      } catch (error) {
        console.error(`   ❌ Error migrating enterprise ${enterprise.name || 'unknown'}:`, error)
        errorCount++
      }
    }
    
    console.log(`\n🎯 Enterprise migration complete!`)
    console.log(`   ✅ Successfully migrated: ${migratedCount} enterprises`)
    console.log(`   ❌ Errors: ${errorCount} enterprises`)
    
  } catch (error) {
    console.error('❌ Error during migration:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

migrateEnterprisesFromMongo()