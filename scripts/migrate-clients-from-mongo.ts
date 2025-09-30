import { MongoClient } from 'mongodb'
import { prisma } from '../lib/prisma'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

interface MongoClient {
  _id: any
  nombre?: string
  razon_social?: string
  rut?: string
  descripcion?: string
  email?: string
  telefono?: string
  website?: string
  direccion?: string
  industria?: string
  tipo_cliente?: string
  moneda?: string
  tarifa_hora?: number
  tipo_contrato?: string
  fecha_fin_contrato?: Date
  compromiso_cliente?: string
  activo?: boolean
  organizacion_id?: string
  created_at?: Date
  updated_at?: Date
}

async function migrateClientsFromMongo() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check available collections
    const collections = await db.listCollections().toArray()
    console.log('📋 Available collections:')
    collections.forEach(col => console.log(`  - ${col.name}`))
    
    // Try different collection names for clients
    const possibleClientCollections = ['clients', 'clientes', 'empresas', 'enterprises', 'users']
    let clientCollection = null
    
    for (const collectionName of possibleClientCollections) {
      const exists = collections.find(col => col.name === collectionName)
      if (exists) {
        const count = await db.collection(collectionName).countDocuments()
        console.log(`\n📊 Found collection '${collectionName}' with ${count} documents`)
        
        // Check a sample document to see if it looks like client data
        const sample = await db.collection(collectionName).findOne()
        if (sample) {
          console.log('🔍 Sample document structure:')
          console.log('   Keys:', Object.keys(sample))
          
          // Check if it has client-like fields
          const clientFields = ['nombre', 'email', 'empresa', 'organizacion', 'telefono', 'industria']
          const hasClientFields = clientFields.some(field => 
            Object.keys(sample).some(key => key.toLowerCase().includes(field))
          )
          
          if (hasClientFields) {
            console.log(`   ✅ This looks like client data!`)
            clientCollection = collectionName
            break
          }
        }
      }
    }
    
    if (!clientCollection) {
      console.log('❌ No suitable client collection found. Let\'s explore what\'s available...')
      
      // Show sample from each collection
      for (const collection of collections) {
        const sample = await db.collection(collection.name).findOne()
        console.log(`\n📋 ${collection.name} sample:`)
        console.log('   Keys:', Object.keys(sample || {}))
        if (sample && (sample.nombre || sample.name || sample.email)) {
          console.log('   Sample data:', JSON.stringify(sample, null, 2))
        }
      }
      return
    }
    
    console.log(`\n🎯 Using collection: ${clientCollection}`)
    
    // Get all client documents
    const mongoClients = await db.collection(clientCollection).find({}).toArray()
    console.log(`\n📊 Found ${mongoClients.length} clients in MongoDB`)
    
    if (mongoClients.length === 0) {
      console.log('❌ No clients found to migrate')
      return
    }
    
    // Show first few to understand structure
    console.log('\n🔍 First 3 client samples:')
    mongoClients.slice(0, 3).forEach((client, index) => {
      console.log(`\n   Client ${index + 1}:`)
      console.log(`     Name: ${client.nombre || client.name || 'N/A'}`)
      console.log(`     Email: ${client.email || 'N/A'}`)
      console.log(`     Industry: ${client.industria || client.industry || client.sector || 'N/A'}`)
      console.log(`     Phone: ${client.telefono || client.phone || 'N/A'}`)
      console.log(`     Type: ${client.tipo || client.type || client.tipo_cliente || 'N/A'}`)
      console.log(`     All keys:`, Object.keys(client))
    })
    
    // Map and migrate clients
    console.log('\n🔄 Starting migration to PostgreSQL...')
    
    let migratedCount = 0
    let errorCount = 0
    
    for (const mongoClient of mongoClients) {
      try {
        // Map MongoDB fields to PostgreSQL fields
        const clientData = {
          nombre: mongoClient.nombre || mongoClient.name || 'Cliente sin nombre',
          slug: (mongoClient.nombre || mongoClient.name || 'cliente')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, ''),
          razon_social: mongoClient.razon_social || mongoClient.legal_name || null,
          rut: mongoClient.rut || mongoClient.tax_id || null,
          descripcion: mongoClient.descripcion || mongoClient.description || 
                      `Cliente migrado desde MongoDB - ${mongoClient.tipo || mongoClient.type || 'Sin tipo'}`,
          
          // Contact information
          email: mongoClient.email || null,
          phone: mongoClient.telefono || mongoClient.phone || null,
          website: mongoClient.website || mongoClient.sitio_web || null,
          address: mongoClient.direccion || mongoClient.address || null,
          
          // Business information
          industry: mongoClient.industria || mongoClient.industry || mongoClient.sector || null,
          currency: mongoClient.moneda || mongoClient.currency || 'CLP',
          hourly_rate: mongoClient.tarifa_hora || mongoClient.hourly_rate || null,
          contract_type: mongoClient.tipo_contrato || mongoClient.contract_type || null,
          contract_end_date: mongoClient.fecha_fin_contrato || mongoClient.contract_end_date || null,
          client_commitment: mongoClient.compromiso_cliente || mongoClient.commitment || null,
          client_type: mongoClient.tipo_cliente || mongoClient.client_type || 'Recurrente',
          
          // System fields
          organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943', // Default to QA org
          activo: mongoClient.activo !== false, // Default to true unless explicitly false
          created_at: mongoClient.created_at || new Date(),
          updated_at: new Date()
        }
        
        // Check if client already exists (by name or email)
        const existingClient = await prisma.cliente.findFirst({
          where: {
            OR: [
              { nombre: clientData.nombre },
              { email: clientData.email }
            ]
          }
        })
        
        if (existingClient) {
          // Update existing client with MongoDB data
          await prisma.cliente.update({
            where: { id: existingClient.id },
            data: {
              industry: clientData.industry,
              email: clientData.email || existingClient.email,
              phone: clientData.phone || existingClient.phone,
              website: clientData.website || existingClient.website,
              address: clientData.address || existingClient.address,
              currency: clientData.currency,
              hourly_rate: clientData.hourly_rate || existingClient.hourly_rate,
              contract_type: clientData.contract_type || existingClient.contract_type,
              client_type: clientData.client_type,
              descripcion: clientData.descripcion,
              updated_at: new Date()
            }
          })
          console.log(`   ✅ Updated existing client: ${clientData.nombre}`)
        } else {
          // Create new client
          await prisma.cliente.create({
            data: clientData
          })
          console.log(`   ✅ Created new client: ${clientData.nombre}`)
        }
        
        migratedCount++
        
      } catch (error) {
        console.error(`   ❌ Error migrating client ${mongoClient.nombre || 'unknown'}:`, error)
        errorCount++
      }
    }
    
    console.log(`\n🎯 Migration complete!`)
    console.log(`   ✅ Successfully migrated: ${migratedCount} clients`)
    console.log(`   ❌ Errors: ${errorCount} clients`)
    
  } catch (error) {
    console.error('❌ Error during migration:', error)
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

migrateClientsFromMongo()