import { prisma } from '../lib/prisma'
import { MongoClient } from 'mongodb'

async function migrateTeamMembersFromMongo() {
  const mongoUri = 'mongodb://localhost:27017'
  const client = new MongoClient(mongoUri)
  
  try {
    console.log('🔍 Migrating team members from MongoDB...\n')
    
    await client.connect()
    const db = client.db('timetracker_legacy')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1' // GUX Technologies
    
    // Get MongoDB users with team relationships
    const mongoUsers = await db.collection('users').find({}).toArray()
    console.log(`📊 Found ${mongoUsers.length} users in MongoDB\n`)
    
    // Get our PostgreSQL teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId }
    })
    
    // Map team names for matching
    const teamMapping: Record<string, string> = {
      'startups': teams.find(t => t.nombre === 'Startups')?.id || '',
      'gladiadores': teams.find(t => t.nombre === 'Gladiadores')?.id || '',
      'supercampeones': teams.find(t => t.nombre === 'Supercampeones')?.id || '',
      'r-solver': teams.find(t => t.nombre === 'R-Solver')?.id || '',
      'diseño': teams.find(t => t.nombre === 'Diseño')?.id || '',
      'diseno': teams.find(t => t.nombre === 'Diseño')?.id || '',
    }
    
    console.log('📋 Processing users and their team assignments...\n')
    
    // Process MongoDB users
    let usersUpdated = 0
    let usersCreated = 0
    
    for (const mongoUser of mongoUsers) {
      // Skip if no email
      if (!mongoUser.email) continue
      
      // Determine role based on MongoDB data
      let role = 'MEMBER'
      if (mongoUser.role === 'admin' || mongoUser.isAdmin) {
        role = 'ADMIN'
      } else if (mongoUser.role === 'leader' || mongoUser.isLeader) {
        role = 'LEADER'
      } else if (mongoUser.role === 'member') {
        role = 'MEMBER'
      }
      
      // Skip ADMIN users as requested - don't modify them
      if (role === 'ADMIN') {
        console.log(`⏭️  Skipping admin: ${mongoUser.email}`)
        continue
      }
      
      // Find team assignment
      let teamId = null
      if (mongoUser.team) {
        const teamKey = mongoUser.team.toLowerCase().replace(/\s+/g, '-')
        teamId = teamMapping[teamKey]
      } else if (mongoUser.teamId) {
        // Try to match by team name in teamId field
        const teamKey = mongoUser.teamId.toLowerCase().replace(/\s+/g, '-')
        teamId = teamMapping[teamKey]
      }
      
      // Check if user exists in PostgreSQL
      const existingUser = await prisma.usuario.findFirst({
        where: { email: mongoUser.email.toLowerCase() }
      })
      
      if (existingUser) {
        // Update existing user with team assignment
        if (teamId && existingUser.rol !== 'ADMIN') {
          await prisma.usuario.update({
            where: { id: existingUser.id },
            data: {
              equipo_id: teamId,
              rol: role as any
            }
          })
          const teamName = teams.find(t => t.id === teamId)?.nombre
          console.log(`✅ Updated: ${existingUser.nombre} ${existingUser.apellido} → ${teamName} (${role})`)
          usersUpdated++
        }
      } else if (teamId && role !== 'ADMIN') {
        // Create new user if they have a team and are not admin
        try {
          const newUser = await prisma.usuario.create({
            data: {
              nombre: mongoUser.firstName || mongoUser.name?.split(' ')[0] || 'Unknown',
              apellido: mongoUser.lastName || mongoUser.name?.split(' ')[1] || 'User',
              email: mongoUser.email.toLowerCase(),
              password_hash: mongoUser.password || '$2b$10$k8Y0HeB.Q0xigF3k5CMfVeQKOIUUbDSCTQ.3KT8OhNGNZTcI3BQHC',
              rol: role as any,
              equipo_id: teamId,
              organizacion_id: organizationId,
              activo: mongoUser.active !== false,
              valor_hora: mongoUser.hourlyRate || 50000,
              created_at: new Date(mongoUser.createdAt || Date.now()),
              updated_at: new Date()
            }
          })
          const teamName = teams.find(t => t.id === teamId)?.nombre
          console.log(`✅ Created: ${newUser.nombre} ${newUser.apellido} → ${teamName} (${role})`)
          usersCreated++
        } catch (error: any) {
          if (error.code === 'P2002') {
            console.log(`⚠️  User ${mongoUser.email} already exists`)
          } else {
            console.log(`❌ Error creating user ${mongoUser.email}:`, error.message)
          }
        }
      }
    }
    
    // Now update team leaders
    console.log('\n👑 Setting team leaders...')
    for (const team of teams) {
      if (!team.lider_id) {
        const leader = await prisma.usuario.findFirst({
          where: {
            equipo_id: team.id,
            rol: 'LEADER',
            activo: true
          }
        })
        
        if (leader) {
          await prisma.equipo.update({
            where: { id: team.id },
            data: { lider_id: leader.id }
          })
          console.log(`✅ Set ${leader.nombre} ${leader.apellido} as leader of ${team.nombre}`)
        }
      }
    }
    
    // Show final stats
    console.log('\n📊 Migration Summary:')
    console.log(`- Users updated: ${usersUpdated}`)
    console.log(`- Users created: ${usersCreated}`)
    
    // Show team composition
    const finalTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: {
          select: {
            usuarios: { where: { activo: true, rol: { in: ['MEMBER', 'LEADER'] } } }
          }
        },
        lider: {
          select: { nombre: true, apellido: true }
        }
      }
    })
    
    console.log('\n📋 Final Team Composition:')
    finalTeams.forEach(team => {
      console.log(`\n${team.nombre}:`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido}`)
      }
      console.log(`  👥 Members: ${team._count.usuarios}`)
    })
    
  } catch (error) {
    console.error('❌ Error migrating team members:', error)
  } finally {
    await client.close()
    await prisma.$disconnect()
  }
}

migrateTeamMembersFromMongo()