import { PrismaClient } from '@prisma/client'
import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017/timetracker_legacy'
const POSTGRES_QA_URL = 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa'

// Role mapping from MongoDB to PostgreSQL
const roleMapping: { [key: string]: string } = {
  'SUPER_ADMIN': 'SUPER_ADMIN',
  'ADMIN': 'ADMIN', 
  'USER': 'MEMBER'
}

async function migrateRoles() {
  const mongoClient = new MongoClient(MONGO_URL)
  const prisma = new PrismaClient({
    datasources: {
      db: { url: POSTGRES_QA_URL }
    }
  })

  try {
    console.log('🔗 Connecting to MongoDB and PostgreSQL...')
    await mongoClient.connect()
    
    const db = mongoClient.db('timetracker_legacy')
    const usersCollection = db.collection('users')

    // Get all users from MongoDB (only ORG type users, active and not deleted)
    const mongoUsers = await usersCollection.find({ 
      type: 'ORG',
      is_deleted: false,
      is_active: true
    }).toArray()

    console.log(`📊 Found ${mongoUsers.length} ORG users in MongoDB`)

    // Get all users from PostgreSQL
    const postgresUsers = await prisma.usuario.findMany({
      where: { activo: true },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true
      }
    })

    console.log(`📊 Found ${postgresUsers.length} users in PostgreSQL`)

    console.log('\n=== ROLE COMPARISON AND UPDATES ===\n')

    const updates: Array<{
      email: string,
      currentRole: string,
      expectedRole: string,
      userId: string
    }> = []

    // Compare roles and find mismatches
    for (const mongoUser of mongoUsers) {
      const postgresUser = postgresUsers.find(u => u.email === mongoUser.email)
      
      if (postgresUser) {
        const mongoRole = mongoUser.role
        const expectedPostgresRole = roleMapping[mongoRole] || 'MEMBER'
        const currentPostgresRole = postgresUser.rol

        if (currentPostgresRole !== expectedPostgresRole) {
          updates.push({
            email: mongoUser.email,
            currentRole: currentPostgresRole,
            expectedRole: expectedPostgresRole,
            userId: postgresUser.id
          })

          console.log(`❌ MISMATCH: ${mongoUser.email}`)
          console.log(`   MongoDB role: ${mongoRole}`)
          console.log(`   Current PostgreSQL role: ${currentPostgresRole}`)
          console.log(`   Expected PostgreSQL role: ${expectedPostgresRole}`)
          console.log('')
        } else {
          console.log(`✅ CORRECT: ${mongoUser.email} - Role: ${currentPostgresRole}`)
        }
      } else {
        console.log(`⚠️  NOT FOUND: ${mongoUser.email} exists in MongoDB but not in PostgreSQL`)
      }
    }

    console.log(`\n📈 SUMMARY:`)
    console.log(`Total MongoDB ORG users: ${mongoUsers.length}`)
    console.log(`Total PostgreSQL users: ${postgresUsers.length}`)
    console.log(`Role updates needed: ${updates.length}`)

    if (updates.length > 0) {
      console.log(`\n🔄 PERFORMING UPDATES...`)
      
      for (const update of updates) {
        try {
          await prisma.usuario.update({
            where: { id: update.userId },
            data: { rol: update.expectedRole }
          })
          console.log(`✅ Updated ${update.email}: ${update.currentRole} → ${update.expectedRole}`)
        } catch (error) {
          console.error(`❌ Failed to update ${update.email}:`, error)
        }
      }
      
      console.log(`\n🎉 Migration completed! Updated ${updates.length} user roles.`)
      
      // Show CEO/CTO users specifically
      const superAdmins = mongoUsers.filter(u => u.role === 'SUPER_ADMIN')
      console.log(`\n👑 CEO/CTO USERS (SUPER_ADMIN):`)
      superAdmins.forEach(user => {
        console.log(`   - ${user.email} (${user.first_name} ${user.last_name})`)
      })
      
    } else {
      console.log(`\n✨ All roles are already correct! No updates needed.`)
    }

  } catch (error) {
    console.error('❌ Error during migration:', error)
    throw error
  } finally {
    await mongoClient.close()
    await prisma.$disconnect()
  }
}

// Execute migration
migrateRoles()
  .then(() => {
    console.log('\n🚀 Migration process completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Migration failed:', error)
    process.exit(1)
  })